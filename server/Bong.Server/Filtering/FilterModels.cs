using System.Text.Json;
using System.Text.Json.Serialization;

namespace Bong.Server.Filtering;

/// <summary>Khớp 1-1 với <c>FilterGroup</c> / <c>FilterCondition</c> phía client (core/filtering.ts).</summary>
public sealed class FilterGroup
{
    /// <summary>"and" | "or"</summary>
    public string Logic { get; set; } = "and";
    /// <summary>Phủ định cả nhóm: NOT (…)</summary>
    public bool Not { get; set; }
    /// <summary>Phần tử là điều kiện hoặc nhóm con — phân biệt bằng có thuộc tính "conditions" hay không.</summary>
    public List<FilterNode> Conditions { get; set; } = [];
}

[JsonConverter(typeof(FilterNodeConverter))]
public sealed class FilterNode
{
    public FilterGroup? Group { get; init; }
    public FilterCondition? Condition { get; init; }
}

public sealed class FilterCondition
{
    public string Field { get; set; } = "";
    /// <summary>contains, equals, gt, between, in, today, lastNDays … (xem FilterOp)</summary>
    public string Op { get; set; } = "";
    public JsonElement? Value { get; set; }
    public JsonElement? Value2 { get; set; }
    public bool Disabled { get; set; }
}

public sealed class SortSpec
{
    public string Field { get; set; } = "";
    /// <summary>"asc" | "desc"</summary>
    public string Dir { get; set; } = "asc";
}

/// <summary>Yêu cầu DataGrid chế độ server: lọc + sắp xếp + phân trang (+ tìm nhanh).</summary>
public sealed class GridRequest
{
    public FilterGroup? Filter { get; set; }
    public List<SortSpec> Sort { get; set; } = [];
    public int Skip { get; set; }
    public int Take { get; set; } = 50;
    /// <summary>Ô tìm nhanh — áp dụng (OR) trên các trường đánh dấu searchable.</summary>
    public string? Search { get; set; }
}

public sealed record GridResult<T>(IReadOnlyList<T> Rows, int Total);

internal sealed class FilterNodeConverter : JsonConverter<FilterNode>
{
    public override FilterNode Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        using var doc = JsonDocument.ParseValue(ref reader);
        var el = doc.RootElement;
        var isGroup = el.EnumerateObject().Any(p => string.Equals(p.Name, "conditions", StringComparison.OrdinalIgnoreCase));
        return isGroup
            ? new FilterNode { Group = el.Deserialize<FilterGroup>(options) }
            : new FilterNode { Condition = el.Deserialize<FilterCondition>(options) };
    }

    public override void Write(Utf8JsonWriter writer, FilterNode value, JsonSerializerOptions options)
    {
        if (value.Group is not null) JsonSerializer.Serialize(writer, value.Group, options);
        else JsonSerializer.Serialize(writer, value.Condition, options);
    }
}

/// <summary>Lỗi do client gửi bộ lọc không hợp lệ (trường không cho phép, phép không hỗ trợ…) → trả 400.</summary>
public sealed class FilterException(string message) : Exception(message);
