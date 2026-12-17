using System.Collections;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace Bong.Server.Validation;

/// <summary>Một quy tắc — cùng định dạng JSON với kiểu <c>Rule</c> của BongForm (trừ custom / async chỉ có ở client).</summary>
public sealed class RuleSpec
{
    public string Type { get; set; } = "";
    public JsonElement? Value { get; set; }
    public string? Field { get; set; }
    public string? Message { get; set; }
}

/// <summary>Tệp quy tắc dùng chung: { labels: { field: label }, rules: { field: RuleSpec[] } }.</summary>
public sealed class RuleContract
{
    public Dictionary<string, string> Labels { get; set; } = [];
    public Dictionary<string, List<RuleSpec>> Rules { get; set; } = [];

    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true, ReadCommentHandling = JsonCommentHandling.Skip };

    public static RuleContract Load(string path) => Parse(File.ReadAllText(path));
    public static RuleContract Parse(string json) => JsonSerializer.Deserialize<RuleContract>(json, Json) ?? new RuleContract();
}

/// <summary>
/// Bản C# của validateSync() trong form/rules.ts — CÙNG thứ tự kiểm tra, CÙNG biểu thức chính quy, CÙNG câu thông báo (vi-VN / en-US).
/// Có test so khớp với client (tests/contract) để hai bên không lệch nhau.
/// </summary>
public static class RuleEngine
{
    public static readonly Regex Email = new(@"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", RegexOptions.Compiled);
    public static readonly Regex PhoneVN = new(@"^(0|\+?84)(3|5|7|8|9)\d{8}$", RegexOptions.Compiled);
    public static readonly Regex Cccd = new(@"^\d{12}$", RegexOptions.Compiled);
    public static readonly Regex TaxCode = new(@"^\d{10}(-?\d{3})?$", RegexOptions.Compiled);
    public static readonly Regex Url = new(@"^https?://[^\s/$.?#].[^\s]*$", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    public static readonly Regex Integer = new(@"^-?\d+$", RegexOptions.Compiled);

    private static readonly CultureInfo Vi = new("vi-VN");
    private static readonly CultureInfo En = new("en-US");

    public static string? Check(object? value, IEnumerable<RuleSpec> rules, string label, object? model, Func<object?, string, object?> getField, string locale = "vi-VN")
    {
        var en = locale.StartsWith("en", StringComparison.OrdinalIgnoreCase);
        var empty = IsEmpty(value);
        foreach (var r in rules)
        {
            if (r.Type is "async" or "custom") continue; // chỉ có ở client — server tự viết rule tương ứng nếu cần
            var msg = r.Message ?? Default(r, label, en);
            switch (r.Type)
            {
                case "required":
                    if (empty) return msg;
                    continue;
                case "match":
                    if (!empty && !Equals(Normalize(value), Normalize(getField(model, r.Field ?? "")))) return msg;
                    continue;
            }
            if (empty) continue; // quy tắc định dạng bỏ qua giá trị rỗng — giống client
            var s = value is string str ? Regex.Replace(str, @"\s", "") : Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
            var raw = value as string ?? Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
            var fail = r.Type switch
            {
                "min" => ToDecimal(value) < Num(r),
                "max" => ToDecimal(value) > Num(r),
                // JS đếm UTF-16 code unit — string.Length của C# cũng vậy
                "minLength" => raw.Length < Num(r),
                "maxLength" => raw.Length > Num(r),
                "minItems" => Count(value) < Num(r),
                "maxItems" => Count(value) > Num(r),
                "pattern" => !new Regex(r.Value?.GetString() ?? "", RegexOptions.None, TimeSpan.FromMilliseconds(200)).IsMatch(raw),
                "email" => !Email.IsMatch(s),
                "phoneVN" => !PhoneVN.IsMatch(s),
                "cccd" => !Cccd.IsMatch(s),
                "taxCode" => !TaxCode.IsMatch(s),
                "url" => !Url.IsMatch(s),
                "integer" => !Integer.IsMatch(s),
                _ => false,
            };
            if (fail) return msg;
        }
        return null;
    }

    public static bool IsEmpty(object? v) => v switch
    {
        null => true,
        string s => s.Trim().Length == 0,
        ICollection c => c.Count == 0,
        _ => false,
    };

    private static object? Normalize(object? v) => v is string s ? s : v is null ? null : Convert.ToString(v, CultureInfo.InvariantCulture);
    private static decimal Num(RuleSpec r) => r.Value?.GetDecimal() ?? 0;
    private static decimal ToDecimal(object? v) => v is string s ? decimal.Parse(s, CultureInfo.InvariantCulture) : Convert.ToDecimal(v, CultureInfo.InvariantCulture);
    private static int Count(object? v) => v is ICollection c ? c.Count : v is IEnumerable e and not string ? e.Cast<object>().Count() : 0;

    /// <summary>Câu thông báo mặc định — giữ trùng chữ với VI / EN trong form/rules.ts.</summary>
    public static string Default(RuleSpec r, string l, bool en)
    {
        var n = r.Value is { ValueKind: JsonValueKind.Number } v ? v.GetDecimal() : 0;
        var fmt = n.ToString("#,##0.##", en ? En : Vi);
        return (r.Type, en) switch
        {
            ("required", false) => $"{l} là bắt buộc",
            ("min", false) => $"{l} tối thiểu {fmt}",
            ("max", false) => $"{l} tối đa {fmt}",
            ("minLength", false) => $"{l} cần ít nhất {n} ký tự",
            ("maxLength", false) => $"{l} tối đa {n} ký tự",
            ("minItems", false) => $"{l}: chọn ít nhất {n} mục",
            ("maxItems", false) => $"{l}: tối đa {n} mục",
            ("email", false) => "Email không hợp lệ",
            ("phoneVN", false) => "Số điện thoại không hợp lệ (10 số, bắt đầu 03/05/07/08/09)",
            ("cccd", false) => "CCCD gồm đúng 12 chữ số",
            ("taxCode", false) => "Mã số thuế gồm 10 hoặc 13 chữ số",
            ("url", false) => "Đường dẫn phải bắt đầu bằng http:// hoặc https://",
            ("integer", false) => "Phải là số nguyên",
            ("match", false) => "Giá trị không khớp",
            ("required", true) => $"{l} is required",
            ("min", true) => $"{l} must be at least {fmt}",
            ("max", true) => $"{l} must be at most {fmt}",
            ("minLength", true) => $"{l} needs at least {n} characters",
            ("maxLength", true) => $"{l} allows at most {n} characters",
            ("minItems", true) => $"{l}: choose at least {n}",
            ("maxItems", true) => $"{l}: at most {n}",
            ("email", true) => "Invalid email address",
            ("phoneVN", true) => "Invalid Vietnamese phone number (10 digits, starting 03/05/07/08/09)",
            ("cccd", true) => "Citizen ID must have exactly 12 digits",
            ("taxCode", true) => "Tax code must have 10 or 13 digits",
            ("url", true) => "URL must start with http:// or https://",
            ("integer", true) => "Must be a whole number",
            ("match", true) => "Values do not match",
            _ => en ? $"{l} is invalid" : $"{l} không hợp lệ",
        };
    }
}
