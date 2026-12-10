namespace Athar.Api.Common;

/// <summary>Names of the rate limit policies registered in Program.cs.</summary>
public static class RateLimitPolicies
{
    /// <summary>
    /// The public status lookup. It asks for a report number and a phone, so without a limit
    /// it would be an oracle anyone could grind through phone numbers with.
    /// </summary>
    public const string TrackLookup = "track-lookup";
}
