using Athar.Api.Models;

namespace Athar.Api.DTOs;

public class ReportQuery
{
    public const int MaxPageSize = 50;

    private int _pageSize = 10;

    public string? Search { get; set; }

    public ReportStatus? Status { get; set; }

    public ReportType? Type { get; set; }

    public string? Governorate { get; set; }

    public Gender? Gender { get; set; }

    /// <summary>Only cases reported missing within the last N days.</summary>
    public int? SinceDays { get; set; }

    /// <summary>Only cases missing for more than N days (the «أكثر من شهر» choice).</summary>
    public int? OlderThanDays { get; set; }

    /// <summary>
    /// The public list only: leave out cases that were resolved (the child was found), so the
    /// number the page shows is the number of cases it actually lists.
    /// </summary>
    public bool ExcludeResolved { get; set; }

    public int? AgeFrom { get; set; }

    public int? AgeTo { get; set; }

    public int Page { get; set; } = 1;

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value <= 0 ? 10 : Math.Min(value, MaxPageSize);
    }
}
