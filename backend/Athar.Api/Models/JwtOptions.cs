namespace Athar.Api.Models;

/// <summary>
/// Bound from the "Jwt" section of appsettings.json. The signing key is never stored in the
/// repository: it comes from the <c>Jwt__Key</c> environment variable on a real host, and only
/// falls back to <see cref="DevelopmentFallbackKey"/> when the app runs in Development.
/// </summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    /// <summary>HS256 needs at least 256 bits (32 bytes) of key material.</summary>
    public const int MinimumKeyBytes = 32;

    /// <summary>Used only when ASPNETCORE_ENVIRONMENT is Development and Jwt__Key is not set.</summary>
    public const string DevelopmentFallbackKey = "ATHAR-DEV-ONLY-signing-key-not-for-deployment-2026-0001";

    public string Key { get; set; } = string.Empty;

    public string Issuer { get; set; } = "Athar.Api";

    public string Audience { get; set; } = "Athar.Web";

    public int ExpiryMinutes { get; set; } = 480;
}
