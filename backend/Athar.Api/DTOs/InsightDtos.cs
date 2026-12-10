namespace Athar.Api.DTOs;

/// <summary>
/// Everything the authority dashboard shows, in one call: the weekly series, the governorate
/// breakdown, the review timings and rates, and the case that has waited longest.
/// Counts only, never a child's location.
/// </summary>
public class AuthorityInsightsDto
{
    /// <summary>The last eight weeks, oldest first. Weeks start on Saturday.</summary>
    public List<WeeklyInsightDto> Weekly { get; set; } = new();

    /// <summary>All 27 governorates, in the order the report form lists them.</summary>
    public List<GovernorateInsightDto> Governorates { get; set; } = new();

    /// <summary>Median hours from submission to the first review decision. Null when nothing was decided.</summary>
    public double? MedianReviewHours { get; set; }

    /// <summary>How many review decisions the median is based on.</summary>
    public int Decisions { get; set; }

    public int Approvals { get; set; }

    public int Rejections { get; set; }

    /// <summary>Approvals as a share of all review decisions (0-100). Null when nothing was decided.</summary>
    public double? ApprovalRate { get; set; }

    /// <summary>Rejections as a share of all review decisions (0-100).</summary>
    public double? RejectionRate { get; set; }

    /// <summary>Confirmed missing/found pairs.</summary>
    public int MatchedPairs { get; set; }

    /// <summary>Matched pairs as a share of all missing-child reports (0-100). Null when there are none.</summary>
    public double? MatchRate { get; set; }

    public OldestPendingDto? OldestPending { get; set; }

    public int TotalReports { get; set; }

    public int TotalMissing { get; set; }

    public int TotalFound { get; set; }
}

public class WeeklyInsightDto
{
    public DateTime WeekStart { get; set; }

    public int Missing { get; set; }

    public int Found { get; set; }

    public int Total { get; set; }
}

public class GovernorateInsightDto
{
    public string Governorate { get; set; } = string.Empty;

    public int Missing { get; set; }

    public int Found { get; set; }

    public int Total { get; set; }

    public int Pending { get; set; }
}

public class OldestPendingDto
{
    public int Id { get; set; }

    public string ReportNumber { get; set; } = string.Empty;

    public string ChildName { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    /// <summary>Whole days the case has been waiting, in Egypt time.</summary>
    public int DaysWaiting { get; set; }
}
