using System.ComponentModel.DataAnnotations;
using Athar.Api.Models;
using Athar.Api.Common;

namespace Athar.Api.DTOs;

/// <summary>
/// What the report form sends. Multipart form data because of the photo.
/// </summary>
public class CreateReportRequest : IValidatableObject
{
    public ReportType Type { get; set; } = ReportType.Missing;

    [Required(ErrorMessage = "اكتب اسم الطفل.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "اسم الطفل لازم يكون بين حرفين و120 حرف.")]
    public string ChildName { get; set; } = string.Empty;

    [Range(0, 18, ErrorMessage = "العمر لازم يكون بين 0 و18 سنة.")]
    public int? Age { get; set; }

    [Range(1900, 2100, ErrorMessage = "سنة الميلاد غير صحيحة.")]
    public int? BirthYear { get; set; }

    public Gender Gender { get; set; } = Gender.Unknown;

    [Required(ErrorMessage = "اختر المحافظة.")]
    [StringLength(60)]
    public string Governorate { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب المنطقة.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "اكتب اسم المنطقة.")]
    public string Area { get; set; } = string.Empty;

    [Required(ErrorMessage = "اختر تاريخ الواقعة.")]
    public DateTime IncidentDate { get; set; }

    [StringLength(20)]
    public string? IncidentTime { get; set; }

    [StringLength(2000, ErrorMessage = "الوصف لازم يكون أقل من 2000 حرف.")]
    public string? Description { get; set; }

    [StringLength(500, ErrorMessage = "وصف الملابس لازم يكون أقل من 500 حرف.")]
    public string? Clothing { get; set; }

    [Required(ErrorMessage = "اكتب اسمك.")]
    [StringLength(120, MinimumLength = 3, ErrorMessage = "اكتب اسمك بالكامل.")]
    public string ReporterName { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب رقم الموبايل.")]
    [Phone(ErrorMessage = "رقم الموبايل غير صحيح.")]
    [StringLength(30)]
    public string ReporterPhone { get; set; } = string.Empty;

    [StringLength(60)]
    public string? ReporterRelation { get; set; }

    /// <summary>The first photo. Kept for older clients; <see cref="Photos"/> is the current field.</summary>
    public IFormFile? Photo { get; set; }

    /// <summary>Up to three photos of the child, in the order the reporter picked them.</summary>
    public List<IFormFile>? Photos { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (IncidentDate == default)
        {
            yield return new ValidationResult("اختر تاريخ الواقعة.", new[] { nameof(IncidentDate) });
        }
        else if (IncidentDate.Date > EgyptTime.Today)
        {
            yield return new ValidationResult("تاريخ الواقعة لا يمكن أن يكون في المستقبل.", new[] { nameof(IncidentDate) });
        }

        if (Age is null && BirthYear is null)
        {
            yield return new ValidationResult("اكتب العمر أو سنة الميلاد.", new[] { nameof(Age) });
        }

        var photoCount = (Photo is null ? 0 : 1) + (Photos?.Count(file => file.Length > 0) ?? 0);

        if (photoCount > 3)
        {
            yield return new ValidationResult("لحد 3 صور للبلاغ الواحد.", new[] { nameof(Photos) });
        }
    }
}

public class ReportDto
{
    public int Id { get; set; }
    public string ReportNumber { get; set; } = string.Empty;
    public ReportType Type { get; set; }
    public string ChildName { get; set; } = string.Empty;
    public int? Age { get; set; }
    public int? BirthYear { get; set; }
    public Gender Gender { get; set; }
    public string Governorate { get; set; } = string.Empty;
    public string Area { get; set; } = string.Empty;
    public DateTime IncidentDate { get; set; }
    public string? IncidentTime { get; set; }
    public string? Description { get; set; }
    public string? Clothing { get; set; }
    public string? PhotoUrl { get; set; }

    /// <summary>Every photo of the child, first one first.</summary>
    public List<string> PhotoUrls { get; set; } = new();

    public ReportStatus Status { get; set; }
    public string? ReviewNote { get; set; }

    /// <summary>The other report of a confirmed match, and its number for display.</summary>
    public int? MatchedReportId { get; set; }
    public string? MatchedReportNumber { get; set; }
    public DateTime? MatchedAt { get; set; }

    /// <summary>A report that looks like the same case submitted twice, if any.</summary>
    public int? DuplicateOfReportId { get; set; }
    public string? DuplicateOfReportNumber { get; set; }
    public int? DuplicateScore { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }

    // Reporter contact details: only ever filled for the authority and admin.
    public string? ReporterName { get; set; }
    public string? ReporterPhone { get; set; }
    public string? ReporterRelation { get; set; }
}

/// <summary>
/// The only shape the public endpoints return. Built field by field from an allowlist, so
/// nothing private (reporter details, area, time, description, clothing, report number,
/// review note) can leak if a field is added to <see cref="ReportDto"/> later.
/// </summary>
public class PublicReportDto
{
    /// <summary>Opaque id for public links. Never the database id.</summary>
    public string PublicId { get; set; } = string.Empty;
    public string ChildName { get; set; } = string.Empty;
    public int? Age { get; set; }
    public string Governorate { get; set; } = string.Empty;

    /// <summary>The date the child went missing ("مفقود منذ").</summary>
    public DateTime IncidentDate { get; set; }

    public string? PhotoUrl { get; set; }

    /// <summary>Every photo of the child, first one first.</summary>
    public List<string> PhotoUrls { get; set; } = new();

    public ReportStatus Status { get; set; }
}

/// <summary>One line of a report's history, as the case page shows it.</summary>
public class ReportEventDto
{
    public ReportEventType Type { get; set; }
    public string? Note { get; set; }
    public string? ActorName { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>Which suggested case the authority is confirming as the same child.</summary>
public class ConfirmMatchRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "اختر الحالة اللي تتطابق مع البلاغ.")]
    public int CandidateId { get; set; }

    [StringLength(1000, ErrorMessage = "الملاحظة لازم تكون أقل من 1000 حرف.")]
    public string? Note { get; set; }
}

public class ReviewRequest
{
    [StringLength(1000, ErrorMessage = "الملاحظة لازم تكون أقل من 1000 حرف.")]
    public string? Note { get; set; }
}

public class MatchReasonDto
{
    public string Label { get; set; } = string.Empty;
    public int Points { get; set; }
    public int MaxPoints { get; set; }
}

public class MatchCandidateDto
{
    public ReportDto Report { get; set; } = new();
    public int Score { get; set; }
    public List<MatchReasonDto> Reasons { get; set; } = new();
}

public class ReportStatsDto
{
    public int Pending { get; set; }
    public int Approved { get; set; }
    public int Rejected { get; set; }
    public int Matched { get; set; }
    public int Resolved { get; set; }
    public int FoundReports { get; set; }
    public int TotalMissing { get; set; }
}
