using System.Globalization;
using System.Text.Json;
using Bong.Server.Validation;
using Xunit;

namespace Bong.Server.Tests;

/// <summary>Cùng tệp ca kiểm thử với tests/unit/contract.test.ts — C# phải ra đúng câu thông báo như client.</summary>
public class RuleParityTests
{
    private static readonly RuleContract Contract = RuleContract.Load(Path.Combine(AppContext.BaseDirectory, "contracts", "risk-create.rules.json"));

    public static IEnumerable<object?[]> Cases()
    {
        using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "contracts", "rule-cases.json")));
        foreach (var c in doc.RootElement.GetProperty("cases").EnumerateArray())
        {
            object? value = c.GetProperty("value").ValueKind switch
            {
                JsonValueKind.String => c.GetProperty("value").GetString(),
                JsonValueKind.Number => c.GetProperty("value").GetDecimal(),
                _ => null,
            };
            foreach (var loc in new[] { "vi-VN", "en-US" })
            {
                var exp = c.GetProperty("expected").GetProperty(loc);
                yield return [c.GetProperty("field").GetString(), value, loc, exp.ValueKind == JsonValueKind.Null ? null : exp.GetString()];
            }
        }
    }

    [Theory, MemberData(nameof(Cases))]
    public void Same_Message_As_Client(string field, object? value, string locale, string? expected)
    {
        var msg = RuleEngine.Check(value, Contract.Rules[field], Contract.Labels[field], null, (_, _) => null, locale);
        Assert.Equal(expected, msg);
    }

    public sealed class RiskCreateDto
    {
        public string? Title { get; set; } public string? Dept { get; set; } public DateTime? Detected { get; set; }
        public int? Likelihood { get; set; } public int? Impact { get; set; } public decimal? Loss { get; set; }
        public string? OwnerEmail { get; set; } public string? OwnerPhone { get; set; } public string? Plan { get; set; } public string? Code { get; set; }
    }

    [Fact]
    public void Validator_Uses_CurrentUICulture()
    {
        CultureInfo.CurrentUICulture = new CultureInfo("en-US");
        var r = new ContractValidator<RiskCreateDto>(Contract).Validate(new RiskCreateDto { Title = "Ngắn", Likelihood = 9 });
        var errors = r.ToProblemErrors();
        Assert.Equal("Tên rủi ro needs at least 10 characters", errors["title"][0]);
        Assert.Equal("Khả năng xảy ra must be at most 5", errors["likelihood"][0]);
        Assert.True(errors.ContainsKey("ownerEmail"));
    }
}
