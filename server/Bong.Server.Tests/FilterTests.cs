using System.Text.Json;
using Bong.Server.Filtering;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Bong.Server.Tests;

public sealed class Risk
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Dept { get; set; } = "";
    public decimal? Loss { get; set; }
    public DateTime Detected { get; set; }
    public bool External { get; set; }
    public int Status { get; set; }
}

public sealed class Db(DbContextOptions<Db> o) : DbContext(o)
{
    public DbSet<Risk> Risks => Set<Risk>();
}

public class FilterTests
{
    private static readonly DateTime Today = new(2026, 12, 15);
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private static readonly GridFieldMap<Risk> Map = new GridFieldMap<Risk>()
        .Text("title", r => r.Title, searchable: true)
        .Set("dept", r => r.Dept)
        .Number("loss", r => r.Loss)
        .Date("detected", r => r.Detected)
        .Boolean("external", r => r.External)
        .Set("status", r => r.Status);

    private static readonly List<Risk> Data =
    [
        new() { Id = 1, Title = "Tín dụng vượt hạn mức", Dept = "Tín dụng", Loss = 2_600_000_000, Detected = Today, Status = 1 },
        new() { Id = 2, Title = "Gián đoạn core banking", Dept = "Công nghệ", Loss = 1_200_000_000, Detected = Today.AddDays(-1), External = true, Status = 2 },
        new() { Id = 3, Title = "Sai sót đối chiếu", Dept = "Vận hành", Loss = null, Detected = Today.AddDays(-40), Status = 1 },
        new() { Id = 4, Title = "Rò rỉ dữ liệu", Dept = "Công nghệ", Loss = 340_000_000, Detected = Today.AddDays(-3), Status = 3 },
    ];

    // LINQ-to-Objects: không có collation → ToLower (vẫn phân biệt dấu)
    private static int[] Run(string filterJson, string? search = null)
    {
        var req = new GridRequest { Filter = JsonSerializer.Deserialize<FilterGroup>(filterJson, Json), Search = search };
        return Data.AsQueryable().ApplyFilter(req, Map, new FilterOptions { AccentInsensitiveCollation = null, Today = Today }).Select(r => r.Id).OrderBy(x => x).ToArray();
    }

    [Fact] public void Contains_IgnoresCase() => Assert.Equal([2], Run("""{"logic":"and","conditions":[{"field":"title","op":"contains","value":"CORE"}]}"""));
    [Fact] public void Number_Between_AnyOrder() => Assert.Equal([2, 4], Run("""{"logic":"and","conditions":[{"field":"loss","op":"between","value":2000000000,"value2":300000000}]}"""));
    [Fact] public void Number_NotEquals_IncludesNull() => Assert.Equal([2, 3, 4], Run("""{"logic":"and","conditions":[{"field":"loss","op":"notEquals","value":2600000000}]}"""));
    [Fact] public void Empty() => Assert.Equal([3], Run("""{"logic":"and","conditions":[{"field":"loss","op":"empty"}]}"""));
    [Fact] public void Date_Today_And_LastNDays() => Assert.Equal([1, 2, 4], Run("""{"logic":"and","conditions":[{"field":"detected","op":"lastNDays","value":7}]}"""));
    [Fact] public void Date_On_FromIsoUtc() => Assert.Equal([2], Run("""{"logic":"and","conditions":[{"field":"detected","op":"on","value":"2026-12-13T17:00:00.000Z"}]}""")); // 0h 14/12 giờ VN
    [Fact] public void In_Array_Of_Numbers() => Assert.Equal([1, 3, 4], Run("""{"logic":"and","conditions":[{"field":"status","op":"in","value":[1,3]}]}"""));
    [Fact] public void In_Text_List() => Assert.Equal([2, 3, 4], Run("""{"logic":"and","conditions":[{"field":"dept","op":"in","value":"công nghệ; vận hành"}]}"""));
    [Fact] public void Or_Not_Nested() => Assert.Equal([1, 3], Run("""{"logic":"and","not":true,"conditions":[{"logic":"or","conditions":[{"field":"external","op":"isTrue"},{"field":"status","op":"in","value":[3]}]}]}"""));
    [Fact] public void Disabled_And_Incomplete_Are_Ignored() => Assert.Equal([1, 2, 3, 4], Run("""{"logic":"and","conditions":[{"field":"title","op":"contains","value":"x","disabled":true},{"field":"loss","op":"gt","value":""}]}"""));
    [Fact] public void Search_Uses_Searchable_Fields() => Assert.Equal([4], Run("""{"logic":"and","conditions":[]}""", "rò rỉ"));

    [Fact]
    public void Unknown_Field_Is_Rejected() =>
        Assert.Throws<FilterException>(() => Run("""{"logic":"and","conditions":[{"field":"passwordHash","op":"equals","value":"x"}]}"""));

    [Fact]
    public void Regex_Is_Rejected_Server_Side() =>
        Assert.Throws<FilterException>(() => Run("""{"logic":"and","conditions":[{"field":"title","op":"matches","value":".*"}]}"""));

    /// <summary>Dịch được sang SQL thật (SQLite) — bắt lỗi biểu thức EF không dịch được.</summary>
    [Fact]
    public async Task Translates_To_Sql_With_Parameters()
    {
        await using var conn = new Microsoft.Data.Sqlite.SqliteConnection("DataSource=:memory:");
        await conn.OpenAsync();
        await using var db = new Db(new DbContextOptionsBuilder<Db>().UseSqlite(conn).Options);
        await db.Database.EnsureCreatedAsync();
        db.Risks.AddRange(Data.Select(r => new Risk { Title = r.Title, Dept = r.Dept, Loss = r.Loss, Detected = r.Detected, External = r.External, Status = r.Status }));
        await db.SaveChangesAsync();
        var req = new GridRequest
        {
            Filter = JsonSerializer.Deserialize<FilterGroup>("""{"logic":"or","conditions":[{"field":"title","op":"startsWith","value":"gián"},{"field":"loss","op":"gte","value":2000000000}]}""", Json),
            Sort = [new SortSpec { Field = "detected", Dir = "desc" }],
            Take = 10,
        };
        // SQLite không có Vietnamese_CI_AI → dùng NOCASE để thử đường Collate
        var opts = new FilterOptions { AccentInsensitiveCollation = "NOCASE", Today = Today };
        var sql = db.Risks.ApplyFilter(req, Map, opts).ToQueryString();
        Assert.Contains("@__", sql); // giá trị đi qua tham số, không nối chuỗi
        var res = await db.Risks.ToGridResultAsync(req, Map, r => r.Id, r => r.Title, opts);
        Assert.Equal(2, res.Total);
    }
}
