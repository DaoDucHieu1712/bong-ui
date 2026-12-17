# Bong.Server — phía .NET cho BongUI

> ⚠️ Mã này **chưa được biên dịch / chạy test** trong môi trường dựng (không có .NET SDK). Hãy chạy
> `dotnet test Bong.Server.Tests` lần đầu và sửa lỗi biên dịch nhỏ nếu có trước khi dùng.

| Thư mục | Nội dung |
|---|---|
| `Bong.Server/Filtering` | `FilterGroup` (khớp JSON client) → `Expression<Func<T,bool>>` cho EF Core; `GridFieldMap<T>` (whitelist trường); `ApplyFilter / ApplySort / ToGridResultAsync` |
| `Bong.Server/Export` | `ExcelExporter` — xuất .xlsx streaming (OpenXmlWriter), định dạng ₫ / % / ngày, cố định tiêu đề, AutoFilter |
| `Bong.Server/Validation` | `RuleContract` + `RuleEngine` (bản C# của `validateSync`) + `ContractValidator<T>` (FluentValidation) |
| `contracts/` | Tệp quy tắc dùng chung client ↔ server và bộ ca kiểm thử đối chiếu |
| `Bong.Sample` | Minimal API mẫu: `/api/risks/grid`, `/api/risks/export`, `/api/risks` |
| `Bong.Server.Tests` | xUnit: ngữ nghĩa bộ lọc, dịch SQL thật (SQLite), đối chiếu thông báo với client |

## DataGrid chế độ server

```ts
// client
const load = async (state) => (await fetch('/api/risks/grid', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept-Language': locale },
  body: JSON.stringify({ filter: state.filter, sort: state.sort, skip: state.skip, take: state.take, search: state.search }),
})).json()   // → { rows, total }
```

```csharp
var map = new GridFieldMap<Risk>()
    .Text("title", r => r.Title, searchable: true)
    .Set("dept", r => r.Department.Name)
    .Number("loss", r => r.EstimatedLoss)
    .Date("detected", r => r.DetectedOn);
app.MapPost("/api/risks/grid", (GridRequest req, AppDb db, CancellationToken ct) =>
    db.Risks.AsNoTracking().ToGridResultAsync(req, map, r => r.Id, r => new { r.Id, r.Title }, ct: ct));
```

- Chỉ trường khai báo trong `GridFieldMap` mới lọc / sắp xếp được; trường lạ → `FilterException` → 400.
- Giá trị đi qua tham số SQL (closure), không nối chuỗi.
- So khớp không dấu bằng collation (`Vietnamese_CI_AI` mặc định, đổi qua `FilterOptions`). Với PostgreSQL dùng collation ICU không phân biệt dấu, hoặc cột chuẩn hoá sẵn.
- Ngày: client gửi ISO UTC → đổi về ngày theo `UtcOffset` (+7); so theo khoảng `[từ 0h, ngày sau 0h)` để dùng index.
- Phép `matches` (regex) bị từ chối ở server. Giới hạn: 100 điều kiện, sâu 5 cấp, 1.000 giá trị cho `in`, `take` ≤ 500.

## Quy tắc dùng chung

```ts
import contract from '../server/contracts/risk-create.rules.json'
const { rules, labels } = ruleContract(contract)
const form = useBongForm({ initialValues, rules, labels, onSubmit: async (v) => {
  const res = await fetch('/api/risks', { method: 'POST', body: JSON.stringify(v), headers: { 'Content-Type': 'application/json', 'Accept-Language': locale } })
  if (res.status === 400) return fromProblemDetails(await res.json())
} })
```

```csharp
builder.Services.AddSingleton(RuleContract.Load("contracts/risk-create.rules.json"));
public sealed class RiskCreateValidator(RuleContract c) : ContractValidator<RiskCreateDto>(c) { /* + rule riêng server */ }
```

`tests/unit/contract.test.ts` (client) và `RuleParityTests` (C#) cùng đọc `contracts/rule-cases.json` → đổi thông báo ở một bên mà quên bên kia thì test đỏ.
