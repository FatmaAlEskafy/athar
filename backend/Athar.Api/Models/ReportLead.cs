namespace Athar.Api.Models;

/// <summary>
/// A lead sent in from the public side of a case: someone who thinks a missing child on the
/// site is the child they found (or that they know something about the case). It is not a
/// report, so it is never published. It only ever shows on the authority's page for that case.
/// </summary>
public class ReportLead
{
    public int Id { get; set; }

    public int ReportId { get; set; }

    public Report? Report { get; set; }

    /// <summary>The name the sender gave.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>The phone the sender gave, so the authority can call them back.</summary>
    public string Phone { get; set; } = string.Empty;

    /// <summary>What they say links their case to this one.</summary>
    public string? Note { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>True once the authority has worked through the lead.</summary>
    public bool IsHandled { get; set; }

    public DateTime? HandledAt { get; set; }
}
