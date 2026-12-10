using System.ComponentModel.DataAnnotations;
using Athar.Api.Models;

namespace Athar.Api.DTOs;

/// <summary>
/// What the reporter types on the status page: the report number they were given and the
/// phone number they used on the report.
/// </summary>
public class TrackReportRequest
{
    [Required(ErrorMessage = "اكتب رقم البلاغ.")]
    [StringLength(30)]
    public string ReportNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب رقم الموبايل اللي استخدمته في البلاغ.")]
    [StringLength(30)]
    public string Phone { get; set; } = string.Empty;
}

/// <summary>
/// The reporter's own view of one report, and nothing else: no other report, no contact
/// details, no internal ids. Built field by field so a new field on Report never leaks here.
/// </summary>
public class TrackedReportDto
{
    public string ReportNumber { get; set; } = string.Empty;
    public ReportType Type { get; set; }
    public string ChildName { get; set; } = string.Empty;
    public ReportStatus Status { get; set; }
    public DateTime IncidentDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }

    /// <summary>The rejection reason, when the report was rejected.</summary>
    public string? ReviewNote { get; set; }

    /// <summary>The public page of the case, once it is published. Null while it is not.</summary>
    public string? PublicId { get; set; }
}
