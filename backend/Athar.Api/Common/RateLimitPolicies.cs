namespace Athar.Api.Common;

/// <summary>Names of the rate limit policies registered in Program.cs.</summary>
public static class RateLimitPolicies
{
    /// <summary>
    /// The public status lookup. It asks for a report number and a phone, so without a limit
    /// it would be an oracle anyone could grind through phone numbers with.
    /// </summary>
    public const string TrackLookup = "track-lookup";

    /// <summary>
    /// Signing in. Without a limit the login form answers password guesses as fast as the
    /// network allows, which is the first thing anyone tries against an authority account.
    /// </summary>
    public const string Login = "auth-login";

    /// <summary>Creating accounts, so nobody fills the users table from a script.</summary>
    public const string Register = "auth-register";

    /// <summary>
    /// Submitting a report. Each one may carry up to 20 MB of photos, so an unthrottled form is
    /// a way to fill the host's disk.
    /// </summary>
    public const string ReportSubmit = "report-submit";

    /// <summary>
    /// The public lead form on a case page. Anonymous and open to anyone, so it gets its own
    /// small budget instead of sharing the report form's.
    /// </summary>
    public const string LeadSubmit = "lead-submit";
}
