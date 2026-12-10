namespace Athar.Api.Models;

/// <summary>What happened to a report.</summary>
public enum ReportEventType
{
    Created,
    Approved,
    Rejected,
    Resolved,
    Reopened,
    Matched
}

/// <summary>
/// One line in a report's history: who did what, when, and the note that came with it.
/// Written by the service on every decision, so the file says why a case is where it is.
/// </summary>
public class ReportEvent
{
    public int Id { get; set; }

    public int ReportId { get; set; }

    public Report? Report { get; set; }

    public ReportEventType Type { get; set; }

    public string? Note { get; set; }

    public int? ActorUserId { get; set; }

    public User? Actor { get; set; }

    /// <summary>The actor's name at the time, so the history survives a rename or a deleted account.</summary>
    public string? ActorName { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
