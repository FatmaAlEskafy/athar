using System.Text.Json;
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
    Task<ReportDto> ReopenAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default);
    Task<ReportDto> ConfirmMatchAsync(int id, int candidateId, int userId, string? note, CancellationToken ct = default);
    Task<List<ReportEventDto>> GetEventsAsync(int id, CancellationToken ct = default);
    Task<List<MatchCandidateDto>> GetMatchesAsync(int id, CancellationToken ct = default);
    Task<ReportStatsDto> GetStatsAsync(CancellationToken ct = default);
    Task<AuthorityInsightsDto> GetInsightsAsync(CancellationToken ct = default);
    Task<TrackedReportDto> TrackAsync(string reportNumber, string phone, CancellationToken ct = default);

    // Leads sent in from the public side of a case.
    Task<LeadDto> CreateLeadAsync(string publicId, CreateLeadRequest request, CancellationToken ct = default);

    Task<List<LeadDto>> GetLeadsAsync(int reportId, CancellationToken ct = default);

    Task<LeadDto> SetLeadHandledAsync(int reportId, int leadId, bool handled, CancellationToken ct = default);
}

public class ReportService : IReportService
{
    /// <summary>How many photos one report may carry.</summary>
    public const int MaxPhotos = 3;

    private const string AlreadyDecidedMessage =
        "البلاغ ده تمت مراجعته بالفعل. لو محتاج تغيّر القرار، استخدم «إعادة فتح البلاغ» واكتب السبب.";

    private readonly AppDbContext _db;
    private readonly IFileStorageService _files;
    private readonly IMatchingService _matching;
    private readonly IPublicIdCodec _publicIds;
    private readonly IPhotoUrlSigner _photoSigner;

    public ReportService(
        AppDbContext db,
        IFileStorageService files,
        IMatchingService matching,
        IPublicIdCodec publicIds,
        IPhotoUrlSigner photoSigner)
    {
        _db = db;
        _files = files;
        _matching = matching;
        _publicIds = publicIds;
        _photoSigner = photoSigner;
    }

    public async Task<ReportDto> CreateAsync(CreateReportRequest request, CancellationToken ct = default)
    {
        // Hard guards so the rules hold even if the client skips model validation.
        if (request.Age is null && request.BirthYear is null)
        {
            throw AppException.BadRequest("اكتب العمر أو سنة الميلاد.");
        }

        if (request.IncidentDate == default || request.IncidentDate.Date > EgyptTime.Today)
        {
            throw AppException.BadRequest("تاريخ الواقعة لا يمكن أن يكون في المستقبل.");
        }

        var uploads = new List<IFormFile>();

        if (request.Photo is not null)
        {
            uploads.Add(request.Photo);
        }

        if (request.Photos is { Count: > 0 })
        {
            uploads.AddRange(request.Photos.Where(file => file.Length > 0));
        }

        if (uploads.Count > MaxPhotos)
        {
            throw AppException.BadRequest($"لحد {MaxPhotos} صور للبلاغ الواحد.");
        }

        var photoPaths = new List<string>();

        foreach (var upload in uploads)
        {
            photoPaths.Add(await _files.SaveAsync(upload, ct));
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
            PhotoPath = photoPaths.FirstOrDefault(),
            PhotoPathsJson = photoPaths.Count > 0 ? JsonSerializer.Serialize(photoPaths) : null,
            Status = ReportStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        // The same case submitted twice is common: a relative submits it again, or the reporter
        // forgets they already did. Flag it for the authority; never merge on our own.
        var duplicate = await _matching.FindLikelyDuplicateAsync(report, ct);

        if (duplicate is not null)
        {
            report.DuplicateOfReportId = duplicate.Report.Id;
            report.DuplicateScore = duplicate.Score;
        }

        _db.Reports.Add(report);
        AddEvent(report, ReportEventType.Created, null, report.ReporterName, null);
        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true, _photoSigner);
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

        // A resolved case stays on the home page as a closed case, but this list is for cases
        // still being looked for, so the page asks for them to be left out of both the rows and the count.
        if (query.ExcludeResolved)
        {
            source = source.Where(r => r.Status != ReportStatus.Resolved);
        }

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
                                          || r.Status == ReportStatus.Matched), ct);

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

        return await ToPagedResultAsync(source, query, includeReporter: true, _photoSigner, ct);
    }

    public async Task<ReportDto> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);
        return await ToDtoWithMatchAsync(report, ct);
    }

    public async Task<ReportDto> ApproveAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);

        // Approve and reject are the decision on a new report. A report that already has a
        // decision is changed through reopen, on purpose, with a reason.
        if (report.Status != ReportStatus.Pending)
        {
            throw AppException.BadRequest(AlreadyDecidedMessage);
        }

        report.Status = ReportStatus.Approved;
        report.ReviewNote = request.Note;
        report.ReviewedAt = DateTime.UtcNow;
        report.ReviewedByUserId = userId;
        report.UpdatedAt = DateTime.UtcNow;

        AddEvent(report, ReportEventType.Approved, userId, await ActorNameAsync(userId, ct), request.Note);

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true, _photoSigner);
    }

    public async Task<ReportDto> RejectAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Note))
        {
            throw AppException.BadRequest("اكتب سبب الرفض.");
        }

        var report = await GetEntityAsync(id, ct);

        if (report.Status != ReportStatus.Pending)
        {
            throw AppException.BadRequest(AlreadyDecidedMessage);
        }

        report.Status = ReportStatus.Rejected;
        report.ReviewNote = request.Note.Trim();
        report.ReviewedAt = DateTime.UtcNow;
        report.ReviewedByUserId = userId;
        report.UpdatedAt = DateTime.UtcNow;

        AddEvent(report, ReportEventType.Rejected, userId, await ActorNameAsync(userId, ct), request.Note);

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true, _photoSigner);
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

        AddEvent(report, ReportEventType.Resolved, userId, await ActorNameAsync(userId, ct), request.Note);

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true, _photoSigner);
    }

    /// <summary>
    /// Undoes a decision and puts the report back in the queue. Explicit, with a reason, so a
    /// published case cannot be taken down (or a closed one reopened) by a stray click.
    /// </summary>
    public async Task<ReportDto> ReopenAsync(int id, int userId, ReviewRequest request, CancellationToken ct = default)
    {
        var report = await GetEntityAsync(id, ct);

        if (report.Status == ReportStatus.Pending)
        {
            throw AppException.BadRequest("البلاغ قيد المراجعة بالفعل.");
        }

        if (string.IsNullOrWhiteSpace(request.Note))
        {
            throw AppException.BadRequest("اكتب سبب إعادة فتح البلاغ.");
        }

        report.Status = ReportStatus.Pending;
        report.ReviewNote = request.Note.Trim();
        report.ReviewedAt = null;
        report.ReviewedByUserId = null;
        report.UpdatedAt = DateTime.UtcNow;

        AddEvent(report, ReportEventType.Reopened, userId, await ActorNameAsync(userId, ct), request.Note);

        await _db.SaveChangesAsync(ct);

        return ReportMapper.ToDto(report, includeReporter: true, _photoSigner);
    }

    /// <summary>
    /// Confirms that this report and one suggested candidate are the same child. Both reports
    /// move to Matched and point at each other, so the case page can open the other side.
    /// </summary>
    public async Task<ReportDto> ConfirmMatchAsync(int id, int candidateId, int userId, string? note, CancellationToken ct = default)
    {
        if (id == candidateId)
        {
            throw AppException.BadRequest("اختر بلاغ تاني للمطابقة.");
        }

        var report = await GetEntityAsync(id, ct);
        var candidate = await _db.Reports.FirstOrDefaultAsync(r => r.Id == candidateId, ct)
                        ?? throw AppException.NotFound("الحالة المحتملة غير موجودة.");

        if (report.Type == candidate.Type)
        {
            throw AppException.BadRequest("المطابقة بتكون بين بلاغ طفل مفقود وبلاغ طفل معثور عليه.");
        }

        if (report.Status is ReportStatus.Rejected or ReportStatus.Resolved
            || candidate.Status is ReportStatus.Rejected or ReportStatus.Resolved)
        {
            throw AppException.BadRequest("لا يمكن مطابقة بلاغ مرفوض أو مقفول.");
        }

        if (report.MatchedReportId is not null || candidate.MatchedReportId is not null)
        {
            throw AppException.BadRequest("فيه بلاغ من الاتنين مرتبط بمطابقة بالفعل.");
        }

        var now = DateTime.UtcNow;
        var trimmed = string.IsNullOrWhiteSpace(note) ? null : note.Trim();

        report.Status = ReportStatus.Matched;
        report.MatchedReportId = candidate.Id;
        report.MatchedAt = now;
        report.UpdatedAt = now;

        candidate.Status = ReportStatus.Matched;
        candidate.MatchedReportId = report.Id;
        candidate.MatchedAt = now;
        candidate.UpdatedAt = now;

        var actor = await ActorNameAsync(userId, ct);
        var reason = string.IsNullOrWhiteSpace(trimmed) ? null : $"{trimmed} — ";

        AddEvent(report, ReportEventType.Matched, userId, actor, $"{reason}تمت المطابقة مع البلاغ {candidate.ReportNumber}");
        AddEvent(candidate, ReportEventType.Matched, userId, actor, $"{reason}تمت المطابقة مع البلاغ {report.ReportNumber}");

        await _db.SaveChangesAsync(ct);

        return await ToDtoWithMatchAsync(report, ct);
    }

    public async Task<List<ReportEventDto>> GetEventsAsync(int id, CancellationToken ct = default)
    {
        var exists = await _db.Reports.AnyAsync(r => r.Id == id, ct);

        if (!exists)
        {
            throw AppException.NotFound("البلاغ غير موجود.");
        }

        var events = await _db.ReportEvents.AsNoTracking()
            .Where(e => e.ReportId == id)
            .OrderBy(e => e.CreatedAt)
            .ThenBy(e => e.Id)
            .ToListAsync(ct);

        return events
            .Select(e => new ReportEventDto
            {
                Type = e.Type,
                Note = e.Note,
                ActorName = e.ActorName,

                // Stored as UTC. Marking it keeps the JSON with a Z, so the browser shows the
                // reader's own time instead of two hours behind for anyone in Egypt.
                CreatedAt = DateTime.SpecifyKind(e.CreatedAt, DateTimeKind.Utc)
            })
            .ToList();
    }

    /// <summary>One line in the report's history. The caller saves it with the change it describes.</summary>
    private void AddEvent(Report report, ReportEventType type, int? actorUserId, string? actorName, string? note)
    {
        _db.ReportEvents.Add(new ReportEvent
        {
            Report = report,
            ReportId = report.Id,
            Type = type,
            ActorUserId = actorUserId,
            ActorName = actorName,
            Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
            CreatedAt = DateTime.UtcNow
        });
    }

    private async Task<string?> ActorNameAsync(int? userId, CancellationToken ct)
    {
        return userId is null
            ? null
            : await _db.Users.AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => u.FullName)
                .FirstOrDefaultAsync(ct);
    }

    /// <summary>The case as the authority sees it, with the number of the matched report.</summary>
    private async Task<ReportDto> ToDtoWithMatchAsync(Report report, CancellationToken ct)
    {
        var dto = ReportMapper.ToDto(report, includeReporter: true, _photoSigner);

        if (report.MatchedReportId is int matchedId)
        {
            dto.MatchedReportNumber = await _db.Reports.AsNoTracking()
                .Where(r => r.Id == matchedId)
                .Select(r => r.ReportNumber)
                .FirstOrDefaultAsync(ct);
        }

        if (report.DuplicateOfReportId is int duplicateId)
        {
            dto.DuplicateOfReportNumber = await _db.Reports.AsNoTracking()
                .Where(r => r.Id == duplicateId)
                .Select(r => r.ReportNumber)
                .FirstOrDefaultAsync(ct);
        }

        return dto;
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

    /// <summary>How many weeks the weekly series covers.</summary>
    private const int InsightWeeks = 8;

    public async Task<AuthorityInsightsDto> GetInsightsAsync(CancellationToken ct = default)
    {
        var reports = await _db.Reports.AsNoTracking()
            .Select(r => new
            {
                r.Id,
                r.ReportNumber,
                r.ChildName,
                r.Type,
                r.Status,
                r.Governorate,
                r.CreatedAt,
                r.ReviewedAt,
                r.MatchedReportId
            })
            .ToListAsync(ct);

        // ---- Weeks: Saturday to Friday, in Egypt time, oldest first ----
        var today = EgyptTime.Today;
        var thisWeek = WeekStart(today);
        var weeks = new List<WeeklyInsightDto>();

        for (var offset = InsightWeeks - 1; offset >= 0; offset--)
        {
            weeks.Add(new WeeklyInsightDto { WeekStart = thisWeek.AddDays(-7 * offset) });
        }

        foreach (var report in reports)
        {
            var start = WeekStart(EgyptTime.ToLocal(report.CreatedAt).Date);
            var bucket = weeks.FirstOrDefault(w => w.WeekStart == start);

            if (bucket is null)
            {
                continue;
            }

            if (report.Type == ReportType.Missing)
            {
                bucket.Missing++;
            }
            else
            {
                bucket.Found++;
            }

            bucket.Total++;
        }

        // ---- Governorates: one row each, zeros included ----
        var governorates = new List<GovernorateInsightDto>();

        void AddGovernorateRow(string name)
        {
            var rows = reports.Where(r => SameGovernorate(r.Governorate, name)).ToList();
            governorates.Add(new GovernorateInsightDto
            {
                Governorate = name,
                Missing = rows.Count(r => r.Type == ReportType.Missing),
                Found = rows.Count(r => r.Type == ReportType.Found),
                Total = rows.Count,
                Pending = rows.Count(r => r.Status == ReportStatus.Pending)
            });
        }

        foreach (var name in EgyptGovernorates.All)
        {
            AddGovernorateRow(name);
        }

        // A governorate typed differently from the list still counts, so nothing silently vanishes.
        foreach (var extra in reports.Select(r => r.Governorate).Distinct()
                     .Where(g => !EgyptGovernorates.All.Any(name => SameGovernorate(name, g))))
        {
            AddGovernorateRow(extra);
        }

        // ---- Submission to review ----
        // ReviewedAt is the source of truth: every decision path sets it, including the seeded
        // demo cases, so the dashboard does not need the event log to be backfilled.
        var reviewed = reports
            .Where(r => r.ReviewedAt is not null && r.Status != ReportStatus.Pending)
            .ToList();

        var waitHours = reviewed
            .Select(r => (r.ReviewedAt!.Value - r.CreatedAt).TotalHours)
            .Where(hours => hours >= 0)
            .OrderBy(hours => hours)
            .ToList();

        double? median = null;

        if (waitHours.Count > 0)
        {
            var middle = waitHours.Count / 2;
            median = waitHours.Count % 2 == 1
                ? waitHours[middle]
                : (waitHours[middle - 1] + waitHours[middle]) / 2;
            median = Math.Round(median.Value, 1);
        }

        // A matched or resolved case only gets there after approval, so it counts as approved.
        var approvals = reviewed.Count(r => r.Status is ReportStatus.Approved or ReportStatus.Matched or ReportStatus.Resolved);
        var rejections = reviewed.Count(r => r.Status == ReportStatus.Rejected);
        var decided = approvals + rejections;

        // Both sides of a confirmed pair point at each other, so halve the links.
        var matchedPairs = reports.Count(r => r.MatchedReportId is not null) / 2;
        var totalMissing = reports.Count(r => r.Type == ReportType.Missing);

        var oldest = reports
            .Where(r => r.Status == ReportStatus.Pending)
            .OrderBy(r => r.CreatedAt)
            .FirstOrDefault();

        return new AuthorityInsightsDto
        {
            Weekly = weeks,
            Governorates = governorates,
            MedianReviewHours = median,
            Decisions = decided,
            Approvals = approvals,
            Rejections = rejections,
            ApprovalRate = decided == 0 ? null : Math.Round(approvals * 100.0 / decided, 1),
            RejectionRate = decided == 0 ? null : Math.Round(rejections * 100.0 / decided, 1),
            MatchedPairs = matchedPairs,
            MatchRate = totalMissing == 0 ? null : Math.Round(matchedPairs * 100.0 / totalMissing, 1),
            OldestPending = oldest is null
                ? null
                : new OldestPendingDto
                {
                    Id = oldest.Id,
                    ReportNumber = oldest.ReportNumber,
                    ChildName = oldest.ChildName,
                    CreatedAt = oldest.CreatedAt,
                    DaysWaiting = Math.Max(0, (today - EgyptTime.ToLocal(oldest.CreatedAt).Date).Days)
                },
            TotalReports = reports.Count,
            TotalMissing = totalMissing,
            TotalFound = reports.Count(r => r.Type == ReportType.Found)
        };
    }

    /// <summary>Governorate names come from a fixed list, but compare them forgivingly.</summary>
    private static bool SameGovernorate(string? left, string? right)
    {
        static string Clean(string? value) =>
            new string((value ?? string.Empty).Where(c => !char.IsWhiteSpace(c)).ToArray());

        return Clean(left) == Clean(right);
    }

    /// <summary>The Saturday that starts the week a date falls in.</summary>
    private static DateTime WeekStart(DateTime date)
    {
        var sinceSaturday = ((int)date.DayOfWeek - (int)DayOfWeek.Saturday + 7) % 7;
        return date.AddDays(-sinceSaturday).Date;
    }

    public async Task<TrackedReportDto> TrackAsync(string reportNumber, string phone, CancellationToken ct = default)
    {
        var number = (reportNumber ?? string.Empty).Trim().ToUpperInvariant().Replace(" ", string.Empty);
        var wanted = NormalizePhone(phone);

        if (number.Length == 0 || wanted.Length == 0)
        {
            throw AppException.BadRequest("اكتب رقم البلاغ ورقم الموبايل.");
        }

        var report = await _db.Reports.AsNoTracking()
            .FirstOrDefaultAsync(r => r.ReportNumber == number, ct);

        // The phone must be the one on the report: the report number alone proves nothing.
        if (report is null || NormalizePhone(report.ReporterPhone) != wanted)
        {
            throw AppException.NotFound("لا يوجد بلاغ بهذا الرقم ورقم الموبايل. راجع البيانات وحاول مرة أخرى.");
        }

        var isPublic = report.Type == ReportType.Missing
                       && report.Status is ReportStatus.Approved or ReportStatus.Matched or ReportStatus.Resolved;

        return new TrackedReportDto
        {
            ReportNumber = report.ReportNumber,
            Type = report.Type,
            ChildName = report.ChildName,
            Status = report.Status,
            IncidentDate = report.IncidentDate,
            CreatedAt = report.CreatedAt,
            ReviewedAt = report.ReviewedAt,
            ReviewNote = report.ReviewNote,
            PublicId = isPublic ? _publicIds.Encode(report.Id) : null
        };
    }

    /// <summary>
    /// Digits only, with the country code turned into the local 0 form, so "+20 108 054 2359"
    /// and "01080542359" are the same number.
    /// </summary>
    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return string.Empty;
        }

        var digits = new string(phone.Where(char.IsDigit).ToArray());

        if (digits.StartsWith("0020", StringComparison.Ordinal))
        {
            digits = digits[4..];
        }
        else if (digits.StartsWith("20", StringComparison.Ordinal) && digits.Length >= 12)
        {
            digits = digits[2..];
        }

        if (digits.Length == 10 && digits.StartsWith('1'))
        {
            digits = "0" + digits;
        }

        return digits;
    }

    private async Task<Report> GetEntityAsync(int id, CancellationToken ct)
    {
        return await _db.Reports.FirstOrDefaultAsync(r => r.Id == id, ct)
               ?? throw AppException.NotFound("البلاغ غير موجود.");
    }

    private static IQueryable<Report> ApplyFilters(IQueryable<Report> source, ReportQuery query, bool publicSearch = false)
    {
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();

            // «احمد» has to find «أحمد», so the term is matched against every common spelling of it.
            var spellings = ArabicSearch.Variants(term);

            if (spellings.Count == 0)
            {
                spellings = new[] { term };
            }

            // Built outside the query so EF sends each spelling as a plain LIKE parameter.
            var patterns = spellings.Select(s => $"%{s}%").ToArray();

            source = publicSearch
                ? source.Where(r => patterns.Any(p => EF.Functions.Like(r.ChildName, p)))
                : source.Where(r =>
                    patterns.Any(p => EF.Functions.Like(r.ChildName, p))
                    || EF.Functions.Like(r.Area, $"%{term}%")
                    || EF.Functions.Like(r.Governorate, $"%{term}%")
                    || EF.Functions.Like(r.ReportNumber, $"%{term}%")
                    || (r.Description != null && EF.Functions.Like(r.Description, $"%{term}%")));
        }

        if (!string.IsNullOrWhiteSpace(query.Governorate))
        {
            source = source.Where(r => r.Governorate == query.Governorate);
        }

        // «مفقود منذ»: the last N days, or everything older than N days.
        if (query.SinceDays is > 0)
        {
            var from = EgyptTime.Today.AddDays(-query.SinceDays.Value);
            source = source.Where(r => r.IncidentDate >= from);
        }

        if (query.OlderThanDays is > 0)
        {
            var before = EgyptTime.Today.AddDays(-query.OlderThanDays.Value);
            source = source.Where(r => r.IncidentDate < before);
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
        IPhotoUrlSigner photoSigner,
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
            Items = items.Select(r => ReportMapper.ToDto(r, includeReporter, photoSigner)).ToList(),
            Page = page,
            PageSize = query.PageSize,
            TotalCount = total
        };
    }

    /// <summary>
    /// A stranger, usually a family that has found a child, points at one public case and says
    /// it looks like theirs. The lead is stored against that case and only the authority sees it.
    /// </summary>
    public async Task<LeadDto> CreateLeadAsync(string publicId, CreateLeadRequest request, CancellationToken ct = default)
    {
        if (!_publicIds.TryDecode(publicId, out var id))
        {
            throw AppException.NotFound("هذا البلاغ غير متاح.");
        }

        // Only a case that is actually public can collect leads, so a pending or rejected
        // report id cannot be used to post into a case nobody can see.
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

        var phone = NormalizePhone(request.Phone);

        if (phone.Length < 7)
        {
            throw AppException.BadRequest("رقم الموبايل غير صحيح.");
        }

        // The same phone writing about the same case again within a day is a double tap, not
        // new information. Hand back the lead that is already there instead of a second row.
        var since = DateTime.UtcNow.AddDays(-1);
        var recent = await _db.ReportLeads
            .Where(l => l.ReportId == report.Id && l.CreatedAt >= since)
            .ToListAsync(ct);

        var duplicate = recent.FirstOrDefault(l => NormalizePhone(l.Phone) == phone);

        if (duplicate is not null)
        {
            return MapLead(duplicate);
        }

        var lead = new ReportLead
        {
            ReportId = report.Id,
            Name = (request.Name ?? string.Empty).Trim(),
            Phone = request.Phone.Trim(),
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim()
        };

        _db.ReportLeads.Add(lead);
        await _db.SaveChangesAsync(ct);

        return MapLead(lead);
    }

    public async Task<List<LeadDto>> GetLeadsAsync(int reportId, CancellationToken ct = default)
    {
        var exists = await _db.Reports.AnyAsync(r => r.Id == reportId, ct);

        if (!exists)
        {
            throw AppException.NotFound("البلاغ غير موجود.");
        }

        var leads = await _db.ReportLeads.AsNoTracking()
            .Where(l => l.ReportId == reportId)
            .OrderByDescending(l => l.CreatedAt)
            .ThenByDescending(l => l.Id)
            .ToListAsync(ct);

        return leads.Select(MapLead).ToList();
    }

    public async Task<LeadDto> SetLeadHandledAsync(int reportId, int leadId, bool handled, CancellationToken ct = default)
    {
        var lead = await _db.ReportLeads
            .FirstOrDefaultAsync(l => l.Id == leadId && l.ReportId == reportId, ct);

        if (lead is null)
        {
            throw AppException.NotFound("المعلومة غير موجودة.");
        }

        lead.IsHandled = handled;
        lead.HandledAt = handled ? DateTime.UtcNow : null;

        await _db.SaveChangesAsync(ct);

        return MapLead(lead);
    }

    private static LeadDto MapLead(ReportLead lead) => new()
    {
        Id = lead.Id,
        Name = lead.Name,
        Phone = lead.Phone,
        Note = lead.Note,
        IsHandled = lead.IsHandled,

        // Stored as UTC; the Z keeps the browser on Cairo time.
        CreatedAt = DateTime.SpecifyKind(lead.CreatedAt, DateTimeKind.Utc),
        HandledAt = lead.HandledAt is null ? null : DateTime.SpecifyKind(lead.HandledAt.Value, DateTimeKind.Utc)
    };
}
