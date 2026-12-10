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

    public int? AgeFrom { get; set; }

    public int? AgeTo { get; set; }

    public int Page { get; set; } = 1;

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value <= 0 ? 10 : Math.Min(value, MaxPageSize);
    }
}
