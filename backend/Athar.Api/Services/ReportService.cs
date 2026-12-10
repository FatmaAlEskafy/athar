using Athar.Api.Common;
using Athar.Api.Data;
using Athar.Api.DTOs;
using Athar.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Services;

public interface IReportService
{
    Task<ReportDto> CreateAsync(CreateReportRequest request, CancellationToken ct = default);
    Task<PagedResult<PublicReportDto>> GetPublicPagedAsync(ReportQuery query, CancellationToken ct = default);
    Task<PublicReportDto> GetPublicByIdAsync(string publicId, CancellationToken ct = default);
    Task<PagedResult<ReportDto>> GetPagedAsync(ReportQuery query, CancellationToken ct = default);
    Task<ReportDto> GetByIdAsync(int id, CancellationToken ct = default);
    Task<ReportDto> ApproveAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default);
    Task<ReportDto> RejectAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default);
    Task<ReportDto> ResolveAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default);
    Task<List<MatchCandidateDto>> GetMatchesAsync(int id, CancellationToken ct = default);
    Task<ReportStatsDto> GetStatsAsync(CancellationToken ct = default);
}

public class ReportService : IReportService
{
    private readonly AppDbContext _db;
    private readonly IFileStorageService _files;
    private readonly IMatchingService _matching;
    private readonly IPublicIdCodec _publicIds;

    public ReportService(AppDbContext db, IFileStorageService files, IMatchingService matching, IPublicIdCodec publicIds)
    {
        _db = db;
        _files = files;
        _matching = matching;
        _publicIds = publicIds;
    }

    public async Task<ReportDto> CreateAsync(CreateReportRequest request, CancellationToken ct = default)
    {
        // Hard guards so the rules hold even if the client skips model validation.
        if (request.Age is null && request.BirthYear is null)
        {
            throw AppException.BadRequest("اكتب العمر أو سنة الميلاد.");
        }

        if (request.IncidentDate == default || request.IncidentDate.Date > DateTime.UtcNow.Date)
        {
            throw AppException.BadRequest("تاريخ الواقعة لا يمكن أن يكون في المستقبل.");
        }

        string? photoPath = null;

        if (request.Photo is not null)
        {
            photoPath = await _files.SaveAsync(request.Photo, ct);
        }

        var nextId = (await _db.Reports.MaxAsync(r => (int?)r.Id, ct) ?? 0) + 1;

        var report = new Report
        {
            ReportNumber = $"ATH-{DateTime.UtcNow:yy}-{1000 + nextId}",
            Type = request.Type,
            ChildName = request.ChildName.Trim(),
            Age = request.Age,
            BirthYear = request.BirthYear,
            Gender = request.Gender,
            Governorate = request.Governorate.Trim(),
            Area = request.Area.Trim(),
            IncidentDate = request.IncidentDate.Date,
            IncidentTime = request.IncidentTime,
            Description = request.Description?.Trim(),
            Clothing = request.Clothing?.Trim(),
            ReporterName = request.ReporterName.Trim(),
            ReporterPhone = request.ReporterPhone.Trim(),
            ReporterRelation = request.ReporterRelation?.Trim(),
            PhotoPath = photoPath,
            Status = ReportStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _db.Reports.Add(report);
        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true);
    }

    public async Task<PagedResult<PublicReportDto>> GetPublicPagedAsync(ReportQuery query, CancellationToken ct = default)
    {
        // Only missing-child reports that the competent authority already approved.
        // Found-child reports are never public.
        var source = _db.Reports.AsNoTracking()
            .Where(r => r.Type == ReportType.Missing
                        && (r.Status == ReportStatus.Approved
                            || r.Status == ReportStatus.Matched
                            || r.Status == ReportStatus.Resolved));

        // The public can search by the child's name only: searching the area, report number
        // or description would reveal details that are not shown to the public.
        source = ApplyFilters(source, query, publicSearch: true);

        var total = await source.CountAsync(ct);
        var page = query.Page < 1 ? 1 : query.Page;

        var items = await source
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(ct);

        return new PagedResult<PublicReportDto>
        {
            Items = items.Select(r => ReportMapper.ToPublicDto(r, _publicIds)).ToList(),
            Page = page,
            PageSize = query.PageSize,
            TotalCount = total
        };
    }

    public async Task<PublicReportDto> GetPublicByIdAsync(string publicId, CancellationToken ct = default)
    {
        if (!_publicIds.TryDecode(publicId, out var id))
        {
            throw AppException.NotFound("هذا البلاغ غير متاح.");
        }

        var report = await _db.Reports.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id
                                      && r.Type == ReportType.Missing
                                      && (r.Status == ReportStatus.Approved
                                          || r.Status == ReportStatus.Matched
                                          || r.Status == ReportStatus.Resolved), ct);

        if (report is null)
        {
            throw AppException.NotFound("هذا البلاغ غير متاح.");
        }

        return ReportMapper.ToPublicDto(report, _publicIds);
    }

    public async Task<PagedResult<ReportDto>> GetPagedAsync(ReportQuery query, CancellationToken ct = default)
    {
        var source = _db.Reports.AsNoTracking();

        if (query.Status is not null)
        {
            source = source.Where(r => r.Status == query.Status);
        }

        if (query.Type is not null)
        {
            source = source.Where(r => r.Type == query.Type);
        }

        source = ApplyFilters(source, query);

        return await ToPagedResultAsync(source, query, includeReporter: true, ct);
    }

    public async Task<ReportDto> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);
        return ReportMapper.ToDto(report, includeReporter: true);
    }

    public async Task<ReportDto> ApproveAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);

        if (report.Status == ReportStatus.Rejected)
        {
            throw AppException.BadRequest("لا يمكن اعتماد بلاغ مرفوض.");
        }

        report.Status = ReportStatus.Approved;
        report.ReviewNote = request.Note;
        report.ReviewedAt = DateTime.UtcNow;
        report.ReviewedByUserId = userId;
        report.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true);
    }

    public async Task<ReportDto> RejectAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Note))
        {
            throw AppException.BadRequest("اكتب سبب الرفض.");
        }

        var report = await GetEntityAsync(id, ct);

        report.Status = ReportStatus.Rejected;
        report.ReviewNote = request.Note.Trim();
        report.ReviewedAt = DateTime.UtcNow;
        report.ReviewedByUserId = userId;
        report.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true);
    }

    public async Task<ReportDto> ResolveAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);

        if (report.Status is ReportStatus.Pending or ReportStatus.Rejected)
        {
            throw AppException.BadRequest("اعتمد البلاغ قبل إغلاقه.");
        }

        report.Status = ReportStatus.Resolved;
        report.ReviewNote = string.IsNullOrWhiteSpace(request.Note) ? report.ReviewNote : request.Note.Trim();
        report.ReviewedAt = DateTime.UtcNow;
        report.ReviewedByUserId = userId;
        report.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true);
    }

    public async Task<List<MatchCandidateDto>> GetMatchesAsync(int id, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);
        return await _matching.FindCandidatesAsync(report, ct);
    }

    public async Task<ReportStatsDto> GetStatsAsync(CancellationToken ct = default)
    {
        var counts = await _db.Reports.AsNoTracking()
            .GroupBy(r => r.Status)
            .Select(group => new { Status = group.Key, Count = group.Count() })
            .ToListAsync(ct);

        int CountOf(ReportStatus status) => counts.FirstOrDefault(c => c.Status == status)?.Count ?? 0;

        return new ReportStatsDto
        {
            Pending = CountOf(ReportStatus.Pending),
            Approved = CountOf(ReportStatus.Approved),
            Rejected = CountOf(ReportStatus.Rejected),
            Matched = CountOf(ReportStatus.Matched),
            Resolved = CountOf(ReportStatus.Resolved),
            FoundReports = await _db.Reports.CountAsync(r => r.Type == ReportType.Found, ct),
            TotalMissing = await _db.Reports.CountAsync(r => r.Type == ReportType.Missing, ct)
        };
    }

    private async Task<Report> GetEntityAsync(int id, CancellationToken ct)
    {
        return await _db.Reports.FirstOrDefaultAsync(r => r.Id == id, ct)
               ?? throw AppException.NotFound("البلاغ غير موجود.");
    }

    private static IQueryable<Report> ApplyFilters(IQueryable<Report> source, ReportQuery query, bool publicSearch = false)
    {
        if (publicSearch && !string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            source = source.Where(r => EF.Functions.Like(r.ChildName, $"%{term}%"));
        }
        else if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();

            source = source.Where(r =>
                EF.Functions.Like(r.ChildName, $"%{term}%")
                || EF.Functions.Like(r.Area, $"%{term}%")
                || EF.Functions.Like(r.Governorate, $"%{term}%")
                || EF.Functions.Like(r.ReportNumber, $"%{term}%")
                || (r.Description != null && EF.Functions.Like(r.Description, $"%{term}%")));
        }

        if (!string.IsNullOrWhiteSpace(query.Governorate))
        {
            source = source.Where(r => r.Governorate == query.Governorate);
        }

        if (query.Gender is not null)
        {
            source = source.Where(r => r.Gender == query.Gender);
        }

        if (query.AgeFrom is not null)
        {
            source = source.Where(r => r.Age != null && r.Age >= query.AgeFrom);
        }

        if (query.AgeTo is not null)
        {
            source = source.Where(r => r.Age != null && r.Age <= query.AgeTo);
        }

        return source;
    }

    private static async Task<PagedResult<ReportDto>> ToPagedResultAsync(
        IQueryable<Report> source,
        ReportQuery query,
        bool includeReporter,
        CancellationToken ct)
    {
        var total = await source.CountAsync(ct);
        var page = query.Page < 1 ? 1 : query.Page;

        var items = await source
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(ct);

        return new PagedResult<ReportDto>
        {
            Items = items.Select(r => ReportMapper.ToDto(r, includeReporter)).ToList(),
            Page = page,
            PageSize = query.PageSize,
            TotalCount = total
        };
    }
}
