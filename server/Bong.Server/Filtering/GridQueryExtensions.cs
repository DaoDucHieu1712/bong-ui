using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace Bong.Server.Filtering;

public static class GridQueryExtensions
{
    /// <summary>Áp dụng lọc + tìm nhanh (không phân trang) — dùng chung cho danh sách và xuất Excel.</summary>
    public static IQueryable<T> ApplyFilter<T>(this IQueryable<T> q, GridRequest req, GridFieldMap<T> map, FilterOptions? options = null)
    {
        var b = new FilterExpressionBuilder<T>(map, options);
        if (b.Build(req.Filter) is { } where) q = q.Where(where);
        if (b.BuildSearch(req.Search) is { } search) q = q.Where(search);
        return q;
    }

    /// <summary>Sắp xếp nhiều cột theo thứ tự client gửi; thêm <paramref name="tieBreaker"/> để phân trang ổn định.</summary>
    public static IQueryable<T> ApplySort<T, TKey>(this IQueryable<T> q, IEnumerable<SortSpec> sort, GridFieldMap<T> map, Expression<Func<T, TKey>> tieBreaker)
    {
        IOrderedQueryable<T>? o = null;
        foreach (var s in sort.Take(5))
        {
            var f = map.Get(s.Field);
            if (!f.Sortable) throw new FilterException($"Trường '{s.Field}' không cho phép sắp xếp.");
            var desc = string.Equals(s.Dir, "desc", StringComparison.OrdinalIgnoreCase);
            o = OrderBy(o ?? (IQueryable<T>)q, f.Selector, desc, o is not null);
        }
        return o is null ? q.OrderBy(tieBreaker) : o.ThenBy(tieBreaker);
    }

    /// <summary>Lọc + sắp xếp + đếm + lấy trang. Take bị kẹp trong [1, 500].</summary>
    public static async Task<GridResult<TOut>> ToGridResultAsync<T, TKey, TOut>(
        this IQueryable<T> q, GridRequest req, GridFieldMap<T> map, Expression<Func<T, TKey>> tieBreaker,
        Expression<Func<T, TOut>> project, FilterOptions? options = null, CancellationToken ct = default)
    {
        var filtered = q.ApplyFilter(req, map, options);
        var total = await filtered.CountAsync(ct);
        var rows = await filtered.ApplySort(req.Sort, map, tieBreaker)
            .Skip(Math.Max(0, req.Skip))
            .Take(Math.Clamp(req.Take, 1, 500))
            .Select(project)
            .ToListAsync(ct);
        return new GridResult<TOut>(rows, total);
    }

    private static IOrderedQueryable<T> OrderBy<T>(IQueryable<T> q, LambdaExpression key, bool desc, bool then)
    {
        var name = (then, desc) switch
        {
            (false, false) => nameof(Queryable.OrderBy),
            (false, true) => nameof(Queryable.OrderByDescending),
            (true, false) => nameof(Queryable.ThenBy),
            (true, true) => nameof(Queryable.ThenByDescending),
        };
        var call = Expression.Call(typeof(Queryable), name, [typeof(T), key.ReturnType], q.Expression, Expression.Quote(key));
        return (IOrderedQueryable<T>)q.Provider.CreateQuery<T>(call);
    }
}
