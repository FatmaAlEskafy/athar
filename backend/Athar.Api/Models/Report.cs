namespace Athar.Api.Models;

/// <summary>
/// One report: either a missing child or a found child.
/// A report is invisible to the public until the competent authority approves it.
/// </summary>
public class Report
{
    public int Id { get; set; }

    /// <summary>Human readable reference shown to the reporter, e.g. ATH-26-1058.</summary>
    public string ReportNumber { get; set; } = string.Empty;

    public ReportType Type { get; set; }

    public string ChildName { get; set; } = string.Empty;

    public int? Age { get; set; }

    /// <summary>Used when the exact age is not known.</summary>
    public int? BirthYear { get; set; }

    public Gender Gender { get; set; } = Gender.Unknown;

    public string Governorate { get; set; } = string.Empty;

    public string Area { get; set; } = string.Empty;

    public DateTime IncidentDate { get; set; }

    /// <summary>Free text such as "14:30" or "بعد العصر".</summary>
    public string? IncidentTime { get; set; }

    public string? Description { get; set; }

    public string? Clothing { get; set; }

    public string ReporterName { get; set; } = string.Empty;

    public string ReporterPhone { get; set; } = string.Empty;

    public string? ReporterRelation { get; set; }

    /// <summary>Relative path under wwwroot, e.g. uploads/ab12.jpg. The first photo.</summary>
    public string? PhotoPath { get; set; }

    /// <summary>
    /// Every photo of the child as a JSON array of relative paths, in the order they were sent
    /// (up to three). PhotoPath keeps the first one, so rows written before this column existed
    /// and anything that reads only PhotoPath still work.
    /// </summary>
    public string? PhotoPathsJson { get; set; }

    public ReportStatus Status { get; set; } = ReportStatus.Pending;

    /// <summary>
    /// The report on the other side of a match the authority confirmed. Both rows point at
    /// each other, so the link works from either case page.
    /// </summary>
    public int? MatchedReportId { get; set; }

    public DateTime? MatchedAt { get; set; }

    /// <summary>
    /// The report this one probably repeats, filled when the same case looks like it was
    /// submitted twice. The authority decides what to do with it; nothing is merged automatically.
    /// </summary>
    public int? DuplicateOfReportId { get; set; }

    /// <summary>How alike the two were, 0 to 100, at the moment this report was submitted.</summary>
    public int? DuplicateScore { get; set; }

    public string? ReviewNote { get; set; }

    public DateTime? ReviewedAt { get; set; }

    public int? ReviewedByUserId { get; set; }

    public User? ReviewedBy { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }
}
