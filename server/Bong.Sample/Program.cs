// Ví dụ Minimal API nối BongUI DataGrid (chế độ server) + BongForm với EF Core / SQL Server.
using System.Globalization;
using System.Text.Json;
using Bong.Server.Export;
using Bong.Server.Filtering;
using Bong.Server.Validation;
using Microsoft.AspNetCore.Localization;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<AppDb>(o => o.UseSqlServer(builder.Configuration.GetConnectionString("Default")));
builder.Services.AddSingleton(RuleContract.Load(Path.Combine(AppContext.BaseDirectory, "contracts", "risk-create.rules.json")));
builder.Services.AddScoped<RiskCreateValidator>();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);
var app = builder.Build();

// Ngôn ngữ thông báo lỗi theo Accept-Language (client gửi theo BongProvider locale)
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture("vi-VN"),
    SupportedCultures = [new CultureInfo("vi-VN"), new CultureInfo("en-US")],
    SupportedUICultures = [new CultureInfo("vi-VN"), new CultureInfo("en-US")],
});

// Lỗi bộ lọc từ client → 400 thay vì 500
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (FilterException ex) { await Results.Problem(ex.Message, statusCode: 400).ExecuteAsync(ctx); }
});

var riskFields = new GridFieldMap<Risk>()
    .Text("code", r => r.Code, searchable: true)
    .Text("title", r => r.Title, searchable: true)
    .Set("dept", r => r.Department.Name)
    .Set("status", r => r.Status)
    .Number("loss", r => r.EstimatedLoss)
    .Number("score", r => r.Likelihood * r.Impact)
    .Date("detected", r => r.DetectedOn)
    .Date("due", r => r.DueOn)
    .Text("owner", r => r.Owner.FullName, searchable: true);

// POST /api/risks/grid  — body = GridRequest (filter/sort/skip/take/search) → { rows, total }
app.MapPost("/api/risks/grid", async (GridRequest req, AppDb db, CancellationToken ct) =>
    await db.Risks.AsNoTracking().ToGridResultAsync(req, riskFields, r => r.Id,
        r => new { r.Id, r.Code, r.Title, Dept = r.Department.Name, r.Status, Loss = r.EstimatedLoss, Score = r.Likelihood * r.Impact, Detected = r.DetectedOn, Due = r.DueOn, Owner = r.Owner.FullName },
        ct: ct));

// POST /api/risks/export — cùng bộ lọc với lưới, xuất toàn bộ (không phân trang), streaming
app.MapPost("/api/risks/export", async (GridRequest req, AppDb db, HttpResponse res, CancellationToken ct) =>
{
    var rows = db.Risks.AsNoTracking().ApplyFilter(req, riskFields).ApplySort(req.Sort, riskFields, r => r.Id)
        .Select(r => new { r.Code, r.Title, Dept = r.Department.Name, r.EstimatedLoss, r.DetectedOn, r.DueOn, Score = r.Likelihood * r.Impact })
        .AsAsyncEnumerable();
    res.ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    res.Headers.ContentDisposition = $"attachment; filename*=UTF-8''{Uri.EscapeDataString($"so-dang-ky-rui-ro-{DateTime.Now:yyyyMMdd}.xlsx")}";
    await ExcelExporter.WriteAsync(res.Body, rows,
    [
        new("Mã", r => r.Code, Width: 12),
        new("Tên rủi ro", r => r.Title, Width: 48),
        new("Đơn vị", r => r.Dept, Width: 22),
        new("Tổn thất ước tính", r => r.EstimatedLoss, ExcelFormat.Currency, 20),
        new("Điểm", r => r.Score, ExcelFormat.Integer, 8),
        new("Ngày phát hiện", r => r.DetectedOn, ExcelFormat.Date, 14),
        new("Hạn xử lý", r => r.DueOn, ExcelFormat.Date, 14),
    ], "Sổ đăng ký", $"Sổ đăng ký rủi ro — xuất lúc {DateTime.Now:dd/MM/yyyy HH:mm}", ct);
});

// POST /api/risks — kiểm tra bằng CÙNG quy tắc với BongForm; lỗi → ValidationProblem (client: fromProblemDetails)
app.MapPost("/api/risks", async (RiskCreateDto dto, RiskCreateValidator validator, AppDb db, CancellationToken ct) =>
{
    var v = await validator.ValidateAsync(dto, ct);
    if (!v.IsValid) return Results.ValidationProblem(v.ToProblemErrors());
    // … lưu
    return Results.Created($"/api/risks/{dto.Code}", null);
});

app.Run();

public sealed class RiskCreateValidator : ContractValidator<RiskCreateDto>
{
    public RiskCreateValidator(RuleContract contract, AppDb db) : base(contract)
    {
        // Quy tắc chỉ server làm được: trùng mã trong DB
        RuleFor(x => x.Code).MustAsync(async (code, ct) => !await db.Risks.AnyAsync(r => r.Code == code, ct))
            .WithMessage(_ => CultureInfo.CurrentUICulture.Name.StartsWith("en") ? "Code already exists" : "Mã rủi ro đã tồn tại")
            .OverridePropertyName("code");
    }
}

public sealed class RiskCreateDto
{
    public string? Code { get; set; }
    public string? Title { get; set; }
    public string? Dept { get; set; }
    public DateTime? Detected { get; set; }
    public int? Likelihood { get; set; }
    public int? Impact { get; set; }
    public decimal? Loss { get; set; }
    public string? OwnerEmail { get; set; }
    public string? OwnerPhone { get; set; }
    public string? Plan { get; set; }
}

public sealed class AppDb(DbContextOptions<AppDb> o) : DbContext(o)
{
    public DbSet<Risk> Risks => Set<Risk>();
}
public sealed class Risk
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Title { get; set; } = "";
    public int DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public int OwnerId { get; set; }
    public Employee Owner { get; set; } = null!;
    public string Status { get; set; } = "new";
    public decimal? EstimatedLoss { get; set; }
    public int Likelihood { get; set; }
    public int Impact { get; set; }
    public DateOnly DetectedOn { get; set; }
    public DateOnly? DueOn { get; set; }
}
public sealed class Department { public int Id { get; set; } public string Name { get; set; } = ""; }
public sealed class Employee { public int Id { get; set; } public string FullName { get; set; } = ""; }
