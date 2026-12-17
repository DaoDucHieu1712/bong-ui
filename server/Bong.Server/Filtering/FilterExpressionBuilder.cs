using System.Globalization;
using System.Linq.Expressions;
using System.Reflection;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Bong.Server.Filtering;

public sealed class FilterOptions
{
    /// <summary>
    /// Collation so khớp không dấu, không phân biệt hoa thường — giống norm() phía client.
    /// SQL Server: "Vietnamese_CI_AI" hoặc "Latin1_General_CI_AI". null → dùng ToLower() (vẫn phân biệt dấu).
    /// Chỉ dùng được với provider quan hệ (EF.Functions.Collate); test LINQ-to-Objects để null.
    /// </summary>
    public string? AccentInsensitiveCollation { get; init; } = "Vietnamese_CI_AI";
    /// <summary>"Hôm nay" theo múi giờ nghiệp vụ (mặc định giờ Việt Nam) — cho phép lọc ngày tương đối.</summary>
    public DateTime Today { get; init; } = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, OperatingSystem.IsWindows() ? "SE Asia Standard Time" : "Asia/Ho_Chi_Minh").Date;
    /// <summary>Độ lệch múi giờ nghiệp vụ — client gửi Date dạng ISO UTC, server đổi về ngày theo giờ này.</summary>
    public TimeSpan UtcOffset { get; init; } = TimeSpan.FromHours(7);
    /// <summary>Giới hạn số phần tử của phép in / notIn và độ sâu nhóm — chặn request quá tải.</summary>
    public int MaxInItems { get; init; } = 1000;
    public int MaxDepth { get; init; } = 5;
    public int MaxConditions { get; init; } = 100;
}

/// <summary>
/// Dịch FilterGroup của client thành Expression&lt;Func&lt;T,bool&gt;&gt; mà EF Core dịch được sang SQL.
/// Ngữ nghĩa khớp testCondition() phía client: nhóm AND/OR/NOT, điều kiện tắt / thiếu giá trị bị bỏ qua,
/// ngày so theo ngày (khoảng [từ 0h, sang ngày sau 0h) để dùng được index), between không cần đúng thứ tự.
/// Giá trị đi qua closure → EF sinh tham số SQL (không nối chuỗi).
/// </summary>
public sealed class FilterExpressionBuilder<T>(GridFieldMap<T> map, FilterOptions? options = null)
{
    private readonly FilterOptions _o = options ?? new FilterOptions();
    private readonly ParameterExpression _p = Expression.Parameter(typeof(T), "x");
    private int _count;

    public Expression<Func<T, bool>>? Build(FilterGroup? group)
    {
        if (group is null) return null;
        _count = 0;
        var body = BuildGroup(group, 0);
        return body is null ? null : Expression.Lambda<Func<T, bool>>(body, _p);
    }

    /// <summary>Tìm nhanh: OR "contains" trên các trường searchable.</summary>
    public Expression<Func<T, bool>>? BuildSearch(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        Expression? acc = null;
        foreach (var f in map.Fields.Where(f => f.Searchable))
        {
            var e = TextOp(Selector(f), "contains", text.Trim());
            acc = acc is null ? e : Expression.OrElse(acc, e);
        }
        return acc is null ? null : Expression.Lambda<Func<T, bool>>(acc, _p);
    }

    private Expression? BuildGroup(FilterGroup g, int depth)
    {
        if (depth > _o.MaxDepth) throw new FilterException("Bộ lọc lồng quá sâu.");
        var parts = new List<Expression>();
        foreach (var n in g.Conditions)
        {
            var e = n.Group is not null ? BuildGroup(n.Group, depth + 1) : n.Condition is not null ? BuildCondition(n.Condition) : null;
            if (e is not null) parts.Add(e);
        }
        if (parts.Count == 0) return null;
        var or = string.Equals(g.Logic, "or", StringComparison.OrdinalIgnoreCase);
        var body = parts.Aggregate((a, b) => or ? Expression.OrElse(a, b) : Expression.AndAlso(a, b));
        return g.Not ? Expression.Not(body) : body;
    }

    private Expression Selector(GridField f) => new Rebind(f.Selector.Parameters[0], _p).Visit(f.Selector.Body)!;

    private Expression? BuildCondition(FilterCondition c)
    {
        if (c.Disabled || !IsActive(c)) return null;
        if (++_count > _o.MaxConditions) throw new FilterException("Quá nhiều điều kiện lọc.");
        var f = map.Get(c.Field);
        var sel = Selector(f);
        var t = sel.Type;
        var u = Nullable.GetUnderlyingType(t) ?? t;

        switch (c.Op)
        {
            case "empty": return IsEmpty(sel);
            case "notEmpty": return Expression.Not(IsEmpty(sel));
            case "isTrue": return Expression.Equal(sel, Value(true, t));
            case "isFalse": return t == typeof(bool) ? Expression.Equal(sel, Value(false, t)) : Expression.NotEqual(sel, Value((bool?)true, t));
            case "in" or "notIn": return In(f, sel, c);
            case "matches": throw new FilterException("Phép 'matches' (biểu thức chính quy) không hỗ trợ phía server.");
        }

        if (f.Kind == FieldKind.Number) return NumberOp(sel, u, c);
        if (f.Kind == FieldKind.Date) return DateOp(sel, u, c);
        if (f.Kind == FieldKind.Text || f.Kind == FieldKind.Set) return TextOp(sel, c.Op, Str(c.Value) ?? "");
        throw new FilterException($"Phép '{c.Op}' không áp dụng cho trường '{c.Field}'.");
    }

    // ───────── Số
    private Expression NumberOp(Expression sel, Type u, FilterCondition c)
    {
        var v = Num(c.Value, u);
        var notNull = NotNull(sel);
        Expression Cmp(Func<Expression, Expression, Expression> op, object val) => And(notNull, op(sel, Value(val, sel.Type)));
        switch (c.Op)
        {
            case "equals": return Cmp(Expression.Equal, v);
            // client: ô trống được tính là "khác" giá trị
            case "notEquals": return Expression.OrElse(Expression.Not(notNull ?? Expression.Constant(true)), Expression.NotEqual(sel, Value(v, sel.Type)));
            case "gt": return Cmp(Expression.GreaterThan, v);
            case "gte": return Cmp(Expression.GreaterThanOrEqual, v);
            case "lt": return Cmp(Expression.LessThan, v);
            case "lte": return Cmp(Expression.LessThanOrEqual, v);
            case "between" or "notBetween":
            {
                var v2 = Num(c.Value2, u);
                var (lo, hi) = Comparer<object>.Default.Compare(v, v2) <= 0 ? (v, v2) : (v2, v);
                var inside = Expression.AndAlso(Expression.GreaterThanOrEqual(sel, Value(lo, sel.Type)), Expression.LessThanOrEqual(sel, Value(hi, sel.Type)));
                return c.Op == "between" ? And(notNull, inside) : And(notNull, Expression.Not(inside));
            }
        }
        throw new FilterException($"Phép '{c.Op}' không áp dụng cho số.");
    }

    // ───────── Ngày: luôn so theo khoảng [from 0h, to+1 0h)
    private Expression DateOp(Expression sel, Type u, FilterCondition c)
    {
        var today = _o.Today.Date;
        (DateTime from, DateTime toExcl)? range = c.Op switch
        {
            "today" => (today, today.AddDays(1)),
            "yesterday" => (today.AddDays(-1), today),
            "thisWeek" => (Monday(today), Monday(today).AddDays(7)),
            "lastWeek" => (Monday(today).AddDays(-7), Monday(today)),
            "thisMonth" => (new DateTime(today.Year, today.Month, 1), new DateTime(today.Year, today.Month, 1).AddMonths(1)),
            "lastMonth" => (new DateTime(today.Year, today.Month, 1).AddMonths(-1), new DateTime(today.Year, today.Month, 1)),
            "thisQuarter" => (new DateTime(today.Year, (today.Month - 1) / 3 * 3 + 1, 1), new DateTime(today.Year, (today.Month - 1) / 3 * 3 + 1, 1).AddMonths(3)),
            "thisYear" => (new DateTime(today.Year, 1, 1), new DateTime(today.Year + 1, 1, 1)),
            "lastNDays" => (today.AddDays(-(Math.Max(1, (int)Num(c.Value, typeof(int))) - 1)), today.AddDays(1)),
            "nextNDays" => (today, today.AddDays(Math.Max(1, (int)Num(c.Value, typeof(int))))),
            "past" => (DateTime.MinValue, today),
            "future" => (today.AddDays(1), DateTime.MaxValue),
            _ => null,
        };
        if (range is null)
        {
            var d = Day(c.Value);
            switch (c.Op)
            {
                case "on" or "equals": range = (d, d.AddDays(1)); break;
                case "before" or "lt": range = (DateTime.MinValue, d); break;
                case "after" or "gt": range = (d.AddDays(1), DateTime.MaxValue); break;
                case "lte": range = (DateTime.MinValue, d.AddDays(1)); break;
                case "gte": range = (d, DateTime.MaxValue); break;
                case "notEquals": return Expression.Not(InRange(sel, u, d, d.AddDays(1)));
                case "between" or "notBetween":
                {
                    var d2 = c.Value2 is { ValueKind: not JsonValueKind.Null and not JsonValueKind.Undefined } ? Day(c.Value2) : d;
                    var (lo, hi) = d <= d2 ? (d, d2) : (d2, d);
                    var inside = InRange(sel, u, lo, hi.AddDays(1));
                    return c.Op == "between" ? inside : And(NotNull(sel), Expression.Not(inside));
                }
                default: throw new FilterException($"Phép '{c.Op}' không áp dụng cho ngày.");
            }
        }
        return InRange(sel, u, range.Value.from, range.Value.toExcl);
    }

    private Expression InRange(Expression sel, Type u, DateTime from, DateTime toExcl)
    {
        Expression? lo = from == DateTime.MinValue ? null : Expression.GreaterThanOrEqual(sel, Value(AsDateType(from, u), sel.Type));
        Expression? hi = toExcl == DateTime.MaxValue ? null : Expression.LessThan(sel, Value(AsDateType(toExcl, u), sel.Type));
        return And(NotNull(sel), lo is null ? hi! : hi is null ? lo : Expression.AndAlso(lo, hi))!;
    }

    private static object AsDateType(DateTime d, Type u) =>
        u == typeof(DateOnly) ? DateOnly.FromDateTime(d)
        : u == typeof(DateTimeOffset) ? new DateTimeOffset(d, TimeZoneInfo.Local.GetUtcOffset(d))
        : d;

    // ───────── Văn bản
    private Expression TextOp(Expression sel, string op, string value)
    {
        Expression s = sel.Type == typeof(string) ? sel : Expression.Call(sel, typeof(object).GetMethod(nameof(ToString))!);
        Expression v = Value(value, typeof(string));
        if (_o.AccentInsensitiveCollation is { } coll)
        {
            s = Collate(s, coll);
        }
        else
        {
            s = Expression.Call(s, typeof(string).GetMethod(nameof(string.ToLower), Type.EmptyTypes)!);
            v = Value(value.ToLowerInvariant(), typeof(string));
        }
        var notNull = NotNull(sel) ?? Expression.Constant(true);
        Expression Call(string m) => Expression.Call(s, typeof(string).GetMethod(m, [typeof(string)])!, v);
        return op switch
        {
            "contains" => Expression.AndAlso(notNull, Call(nameof(string.Contains))),
            "notContains" => Expression.OrElse(Expression.Not(notNull), Expression.Not(Call(nameof(string.Contains)))),
            "startsWith" => Expression.AndAlso(notNull, Call(nameof(string.StartsWith))),
            "endsWith" => Expression.AndAlso(notNull, Call(nameof(string.EndsWith))),
            "equals" => Expression.Equal(s, v),
            "notEquals" => Expression.OrElse(Expression.Not(notNull), Expression.NotEqual(s, v)),
            _ => throw new FilterException($"Phép '{op}' không áp dụng cho văn bản."),
        };
    }

    private static readonly MethodInfo CollateMethod = typeof(RelationalDbFunctionsExtensions)
        .GetMethods().Single(m => m.Name == nameof(RelationalDbFunctionsExtensions.Collate)).MakeGenericMethod(typeof(string));

    private static Expression Collate(Expression s, string collation) =>
        Expression.Call(CollateMethod, Expression.Constant(EF.Functions), s, Expression.Constant(collation));

    // ───────── in / notIn
    private Expression In(GridField f, Expression sel, FilterCondition c)
    {
        Expression hit;
        if (c.Value is { ValueKind: JsonValueKind.Array } arr)
        {
            var u = Nullable.GetUnderlyingType(sel.Type) ?? sel.Type;
            var items = arr.EnumerateArray().Take(_o.MaxInItems + 1).ToList();
            if (items.Count > _o.MaxInItems) throw new FilterException($"Tối đa {_o.MaxInItems} giá trị cho phép 'in'.");
            var listType = typeof(List<>).MakeGenericType(sel.Type);
            var list = (System.Collections.IList)Activator.CreateInstance(listType)!;
            foreach (var it in items) list.Add(it.ValueKind == JsonValueKind.Null ? null : Convert(it, u));
            var contains = listType.GetMethod("Contains", [sel.Type])!;
            hit = Expression.Call(Holder(list, listType), contains, sel);
        }
        else
        {
            // client cho phép nhập "a, b; c" → so khớp văn bản bằng (không dấu)
            var vals = (Str(c.Value) ?? "").Split([',', ';', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (vals.Length > _o.MaxInItems) throw new FilterException($"Tối đa {_o.MaxInItems} giá trị cho phép 'in'.");
            hit = vals.Select(v => TextOp(sel, "equals", v)).Aggregate(Expression.OrElse);
        }
        return c.Op == "in" ? hit : Expression.Not(hit);
    }

    // ───────── Tiện ích
    private static bool IsActive(FilterCondition c) => c.Op switch
    {
        "empty" or "notEmpty" or "isTrue" or "isFalse" or "today" or "yesterday" or "thisWeek" or "lastWeek" or "thisMonth" or "lastMonth" or "thisQuarter" or "thisYear" or "past" or "future" => true,
        "between" or "notBetween" => HasValue(c.Value) && HasValue(c.Value2),
        "lastNDays" or "nextNDays" => c.Value is { ValueKind: JsonValueKind.Number } n && n.GetDouble() >= 1 || c.Value is { ValueKind: JsonValueKind.String } s && double.TryParse(s.GetString(), CultureInfo.InvariantCulture, out var d) && d >= 1,
        "in" or "notIn" => c.Value is { ValueKind: JsonValueKind.Array } a ? a.GetArrayLength() > 0 : !string.IsNullOrWhiteSpace(Str(c.Value)),
        _ => HasValue(c.Value),
    };

    private static bool HasValue(JsonElement? v) => v is { } e && e.ValueKind is not (JsonValueKind.Null or JsonValueKind.Undefined) && !(e.ValueKind == JsonValueKind.String && string.IsNullOrWhiteSpace(e.GetString()));

    private static Expression IsEmpty(Expression sel)
    {
        if (sel.Type == typeof(string))
            return Expression.OrElse(Expression.Equal(sel, Expression.Constant(null, typeof(string))), Expression.Equal(sel, Expression.Constant("")));
        return NotNull(sel) is { } nn ? Expression.Not(nn) : Expression.Constant(false);
    }

    private static Expression? NotNull(Expression sel) =>
        !sel.Type.IsValueType || Nullable.GetUnderlyingType(sel.Type) is not null ? Expression.NotEqual(sel, Expression.Constant(null, sel.Type)) : null;

    private static Expression And(Expression? a, Expression b) => a is null ? b : Expression.AndAlso(a, b);

    private static DateTime Monday(DateTime d) => d.AddDays(-(((int)d.DayOfWeek + 6) % 7));

    private static string? Str(JsonElement? v) => v is null ? null : v.Value.ValueKind == JsonValueKind.String ? v.Value.GetString() : v.Value.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined ? null : v.Value.GetRawText();

    private static object Num(JsonElement? v, Type u)
    {
        var s = Str(v) ?? throw new FilterException("Thiếu giá trị số.");
        if (!decimal.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var d)) throw new FilterException($"'{s}' không phải số.");
        return System.Convert.ChangeType(d, u, CultureInfo.InvariantCulture);
    }

    /// <summary>Client gửi ISO (toISOString, UTC) hoặc "yyyy-MM-dd" → lấy NGÀY theo múi giờ nghiệp vụ.</summary>
    private DateTime Day(JsonElement? v)
    {
        var s = Str(v) ?? throw new FilterException("Thiếu giá trị ngày.");
        if (DateTime.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d0)) return d0;
        if (!DateTimeOffset.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto)) throw new FilterException($"'{s}' không phải ngày.");
        return dto.ToOffset(_o.UtcOffset).Date;
    }

    private object? Convert(JsonElement e, Type u)
    {
        if (u == typeof(string)) return e.ValueKind == JsonValueKind.String ? e.GetString() : e.GetRawText();
        if (u.IsEnum) return e.ValueKind == JsonValueKind.Number ? Enum.ToObject(u, e.GetInt32()) : Enum.Parse(u, e.GetString()!, true);
        if (u == typeof(Guid)) return e.GetGuid();
        if (u == typeof(bool)) return e.ValueKind == JsonValueKind.True || e.ValueKind == JsonValueKind.String && bool.Parse(e.GetString()!);
        if (u == typeof(DateTime) || u == typeof(DateOnly) || u == typeof(DateTimeOffset)) return AsDateType(Day(e), u);
        return Num(e, u);
    }

    /// <summary>Đặt giá trị vào closure để EF Core sinh tham số SQL thay vì hằng số.</summary>
    private static Expression Value(object? value, Type type)
    {
        var holderType = typeof(ValueHolder<>).MakeGenericType(type);
        var holder = Activator.CreateInstance(holderType, value is null ? null : type == value.GetType() || Nullable.GetUnderlyingType(type) == value.GetType() ? value : System.Convert.ChangeType(value, Nullable.GetUnderlyingType(type) ?? type, CultureInfo.InvariantCulture))!;
        return Expression.Property(Expression.Constant(holder), nameof(ValueHolder<object>.Value));
    }

    private static Expression Holder(object list, Type listType)
    {
        var holderType = typeof(ValueHolder<>).MakeGenericType(listType);
        return Expression.Property(Expression.Constant(Activator.CreateInstance(holderType, list)), "Value");
    }

    private sealed class Rebind(ParameterExpression from, ParameterExpression to) : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node) => node == from ? to : base.VisitParameter(node);
    }
}

internal sealed class ValueHolder<TValue>(TValue value)
{
    public TValue Value { get; } = value;
}
