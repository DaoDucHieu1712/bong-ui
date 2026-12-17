using System.Collections.Concurrent;
using System.Globalization;
using System.Reflection;
using FluentValidation;

namespace Bong.Server.Validation;

/// <summary>
/// FluentValidation validator dựng từ RuleContract — server kiểm tra đúng những gì BongForm đã kiểm tra ở client.
/// Tên trường trong hợp đồng là camelCase của thuộc tính C# (title ↔ Title). Thêm rule riêng của server
/// (trùng mã trong DB, quyền…) bằng cách kế thừa và gọi RuleFor như bình thường.
/// <code>
/// public sealed class RiskCreateValidator(RuleContract c) : ContractValidator&lt;RiskCreateDto&gt;(c)
/// {
///     // + RuleFor(x => x.Code).MustAsync(NotExists).WithMessage("Mã đã tồn tại");
/// }
/// </code>
/// Ngôn ngữ thông báo theo CultureInfo.CurrentUICulture (đặt bằng RequestLocalization) — khớp BongProvider locale.
/// </summary>
public class ContractValidator<T> : AbstractValidator<T>
{
    private static readonly ConcurrentDictionary<string, PropertyInfo?> Props = new(StringComparer.OrdinalIgnoreCase);

    public ContractValidator(RuleContract contract)
    {
        foreach (var (field, rules) in contract.Rules)
        {
            var prop = Prop(field) ?? throw new InvalidOperationException($"{typeof(T).Name} không có thuộc tính cho trường '{field}' trong hợp đồng quy tắc.");
            var label = contract.Labels.TryGetValue(field, out var l) ? l : field;
            RuleFor(x => prop.GetValue(x))
                .Custom((value, ctx) =>
                {
                    var msg = RuleEngine.Check(value, rules, label, ctx.InstanceToValidate, (m, f) => m is null ? null : Prop(f)?.GetValue(m), CultureInfo.CurrentUICulture.Name);
                    if (msg is not null) ctx.AddFailure(field, msg);
                })
                .OverridePropertyName(field);
        }
    }

    private static PropertyInfo? Prop(string field) =>
        Props.GetOrAdd(field, f => typeof(T).GetProperty(f, BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase));
}

public static class ValidationResultExtensions
{
    /// <summary>{ field: [msg] } — dùng với Results.ValidationProblem(); client đổi bằng fromProblemDetails().</summary>
    public static IDictionary<string, string[]> ToProblemErrors(this FluentValidation.Results.ValidationResult r) =>
        r.Errors.GroupBy(e => e.PropertyName).ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).Distinct().ToArray());
}
