using System.Linq.Expressions;

namespace Bong.Server.Filtering;

public enum FieldKind { Text, Number, Date, Boolean, Set }

public sealed record GridField(string Name, FieldKind Kind, LambdaExpression Selector, bool Sortable, bool Searchable);

/// <summary>
/// Danh sách trường client ĐƯỢC PHÉP lọc / sắp xếp (whitelist) — tên trường client → biểu thức thuộc tính.
/// Không bao giờ dùng tên trường từ client để tra thuộc tính bằng reflection: client chỉ lọc được những gì đã khai báo.
/// <code>
/// var map = new GridFieldMap&lt;Risk&gt;()
///     .Text("title", r => r.Title, searchable: true)
///     .Set("dept", r => r.Department.Name)        // đi qua navigation được
///     .Number("loss", r => r.EstimatedLoss)
///     .Date("detected", r => r.DetectedOn)
///     .Boolean("external", r => r.IsExternal);
/// </code>
/// </summary>
public sealed class GridFieldMap<T>
{
    private readonly Dictionary<string, GridField> _fields = new(StringComparer.OrdinalIgnoreCase);

    public IReadOnlyCollection<GridField> Fields => _fields.Values;

    public GridFieldMap<T> Text(string name, Expression<Func<T, string?>> selector, bool sortable = true, bool searchable = false) => Add(name, FieldKind.Text, selector, sortable, searchable);
    public GridFieldMap<T> Number<TNum>(string name, Expression<Func<T, TNum>> selector, bool sortable = true) => Add(name, FieldKind.Number, selector, sortable, false);
    public GridFieldMap<T> Date<TDate>(string name, Expression<Func<T, TDate>> selector, bool sortable = true) => Add(name, FieldKind.Date, selector, sortable, false);
    public GridFieldMap<T> Boolean(string name, Expression<Func<T, bool>> selector, bool sortable = true) => Add(name, FieldKind.Boolean, selector, sortable, false);
    public GridFieldMap<T> Boolean(string name, Expression<Func<T, bool?>> selector, bool sortable = true) => Add(name, FieldKind.Boolean, selector, sortable, false);
    /// <summary>Giá trị rời rạc (mã trạng thái, đơn vị, enum…) — dùng với in / notIn.</summary>
    public GridFieldMap<T> Set<TValue>(string name, Expression<Func<T, TValue>> selector, bool sortable = true, bool searchable = false) => Add(name, FieldKind.Set, selector, sortable, searchable);

    private GridFieldMap<T> Add(string name, FieldKind kind, LambdaExpression selector, bool sortable, bool searchable)
    {
        _fields[name] = new GridField(name, kind, selector, sortable, searchable);
        return this;
    }

    public GridField Get(string name) =>
        _fields.TryGetValue(name, out var f) ? f : throw new FilterException($"Trường '{name}' không được phép lọc / sắp xếp.");
}
