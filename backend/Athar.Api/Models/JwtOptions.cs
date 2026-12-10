namespace Athar.Api.Models;

/// <summary>Bound from the "Jwt" section of appsettings.json.</summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Key { get; set; } = string.Empty;

    public string Issuer { get; set; } = "Athar.Api";

    public string Audience { get; set; } = "Athar.Web";

    public int ExpiryMinutes { get; set; } = 480;
}
