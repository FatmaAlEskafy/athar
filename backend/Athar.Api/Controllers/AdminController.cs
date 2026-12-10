using System.Security.Claims;
using Athar.Api.DTOs;
using Athar.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Athar.Api.Controllers;

/// <summary>
/// Account management. Admin only: a reviewer (Authority) can decide cases but cannot create,
/// disable or list accounts.
/// </summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAccountService _accounts;

    public AdminController(IAccountService accounts)
    {
        _accounts = accounts;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0");

    [HttpGet("users")]
    public async Task<ActionResult<List<AdminUserDto>>> GetUsers(CancellationToken ct)
    {
        return Ok(await _accounts.GetUsersAsync(ct));
    }

    [HttpPost("users")]
    public async Task<ActionResult<AdminUserDto>> Create([FromBody] CreateAccountRequest request, CancellationToken ct)
    {
        return StatusCode(StatusCodes.Status201Created, await _accounts.CreateAsync(request, ct));
    }

    [HttpPost("users/{id:int}/active")]
    public async Task<ActionResult<AdminUserDto>> SetActive(int id, [FromBody] SetActiveRequest request, CancellationToken ct)
    {
        return Ok(await _accounts.SetActiveAsync(id, request.IsActive, CurrentUserId, ct));
    }
}
