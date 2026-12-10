using System.Security.Claims;
using Athar.Api.Common;
using Athar.Api.DTOs;
using Athar.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Athar.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private const string AuthorityRoles = "Authority,Admin";

    private readonly IReportService _reports;

    public ReportsController(IReportService reports)
    {
        _reports = reports;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0");

    // ---------------------------------------------------------------------
    // Public: only approved missing-child reports. Found-child reports are
    // never exposed here.
    // ---------------------------------------------------------------------

    [HttpGet("public")]
    [AllowAnonymous]
    public async Task<ActionResult<PagedResult<PublicReportDto>>> GetPublic([FromQuery] ReportQuery query, CancellationToken ct)
    {
        return Ok(await _reports.GetPublicPagedAsync(query, ct));
    }

    /// <summary>One approved missing-child report by its opaque public id (never the database id).</summary>
    [HttpGet("public/{publicId}")]
    [AllowAnonymous]
    public async Task<ActionResult<PublicReportDto>> GetPublicById(string publicId, CancellationToken ct)
    {
        return Ok(await _reports.GetPublicByIdAsync(publicId, ct));
    }

    /// <summary>
    /// The reporter's own status page: report number plus the phone used on the report.
    /// Rate limited, because the phone is the only thing that makes the number hard to guess.
    /// </summary>
    [HttpPost("track")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.TrackLookup)]
    public async Task<ActionResult<TrackedReportDto>> Track([FromBody] TrackReportRequest request, CancellationToken ct)
    {
        return Ok(await _reports.TrackAsync(request.ReportNumber, request.Phone, ct));
    }

    /// <summary>
    /// The public lead form on a case page: a family that found a child points at this case.
    /// Anonymous and rate limited; only the authority ever reads the leads back.
    /// </summary>
    [HttpPost("public/{publicId}/leads")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.LeadSubmit)]
    public async Task<ActionResult<LeadDto>> CreateLead(string publicId, [FromBody] CreateLeadRequest request, CancellationToken ct)
    {
        return StatusCode(StatusCodes.Status201Created, await _reports.CreateLeadAsync(publicId, request, ct));
    }

    /// <summary>Anyone can submit a report. It stays pending until the competent authority reviews it.</summary>
    [HttpPost]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.ReportSubmit)]
    [RequestSizeLimit(20 * 1024 * 1024)]
    public async Task<ActionResult<ReportDto>> Create([FromForm] CreateReportRequest request, CancellationToken ct)
    {
        // A new report is pending, so it has no public page yet: no Location header.
        var created = await _reports.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    // ---------------------------------------------------------------------
    // Authority / admin only
    // ---------------------------------------------------------------------

    [HttpGet]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<PagedResult<ReportDto>>> GetQueue([FromQuery] ReportQuery query, CancellationToken ct)
    {
        return Ok(await _reports.GetPagedAsync(query, ct));
    }

    [HttpGet("stats")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportStatsDto>> GetStats(CancellationToken ct)
    {
        return Ok(await _reports.GetStatsAsync(ct));
    }

    /// <summary>The authority dashboard: weekly series, governorate counts, timings, rates and the oldest pending case.</summary>
    [HttpGet("insights")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<AuthorityInsightsDto>> GetInsights(CancellationToken ct)
    {
        return Ok(await _reports.GetInsightsAsync(ct));
    }

    /// <summary>
    /// The same numbers as the dashboard, as a CSV the authority can hand over. Aggregates only:
    /// no reporter names, no phones, no photos.
    /// </summary>
    [HttpGet("insights/export")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<IActionResult> ExportInsights(CancellationToken ct)
    {
        var data = await _reports.GetInsightsAsync(ct);
        var bytes = InsightsCsv.Build(data, EgyptTime.ToLocal(DateTime.UtcNow), "أثر");
        var fileName = $"athar-report-{EgyptTime.Today:yyyy-MM-dd}.csv";

        return File(bytes, "text/csv; charset=utf-8", fileName);
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> GetById(int id, CancellationToken ct)
    {
        return Ok(await _reports.GetByIdAsync(id, ct));
    }

    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> Approve(int id, [FromBody] ReviewRequest request, CancellationToken ct)
    {
        return Ok(await _reports.ApproveAsync(id, CurrentUserId, request, ct));
    }

    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> Reject(int id, [FromBody] ReviewRequest request, CancellationToken ct)
    {
        return Ok(await _reports.RejectAsync(id, CurrentUserId, request, ct));
    }

    /// <summary>Undoes a decision and returns the report to the review queue. A reason is required.</summary>
    [HttpPost("{id:int}/reopen")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> Reopen(int id, [FromBody] ReviewRequest request, CancellationToken ct)
    {
        return Ok(await _reports.ReopenAsync(id, CurrentUserId, request, ct));
    }

    [HttpPost("{id:int}/resolve")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> Resolve(int id, [FromBody] ReviewRequest request, CancellationToken ct)
    {
        return Ok(await _reports.ResolveAsync(id, CurrentUserId, request, ct));
    }

    /// <summary>Confirms one suggested case as the same child: both reports become Matched and link.</summary>
    [HttpPost("{id:int}/match")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<ReportDto>> ConfirmMatch(int id, [FromBody] ConfirmMatchRequest request, CancellationToken ct)
    {
        return Ok(await _reports.ConfirmMatchAsync(id, request.CandidateId, CurrentUserId, request.Note, ct));
    }

    /// <summary>The report's history: who did what, when, and with which note.</summary>
    [HttpGet("{id:int}/leads")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<List<LeadDto>>> GetLeads(int id, CancellationToken ct)
    {
        return Ok(await _reports.GetLeadsAsync(id, ct));
    }

    [HttpPost("{id:int}/leads/{leadId:int}/handled")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<LeadDto>> SetLeadHandled(int id, int leadId, [FromBody] LeadHandledRequest request, CancellationToken ct)
    {
        return Ok(await _reports.SetLeadHandledAsync(id, leadId, request.Handled, ct));
    }

    [HttpGet("{id:int}/events")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<List<ReportEventDto>>> GetEvents(int id, CancellationToken ct)
    {
        return Ok(await _reports.GetEventsAsync(id, ct));
    }

    /// <summary>Ranked candidate matches for this report, highest score first.</summary>
    [HttpGet("{id:int}/matches")]
    [Authorize(Roles = AuthorityRoles)]
    public async Task<ActionResult<List<MatchCandidateDto>>> GetMatches(int id, CancellationToken ct)
    {
        return Ok(await _reports.GetMatchesAsync(id, ct));
    }
}
