using System.Security.Claims;
using Athar.Api.Data;
using Athar.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Middleware;

/// <summary>
/// A token stays valid until it expires, so an account switched off by an admin would keep
/// working for up to eight hours. This checks the account on every authenticated request and
/// refuses it the moment it is off, which is what "disabled" has to mean.
/// It also compares the role in the token with the role stored now, so a token issued before an
/// account was demoted cannot keep acting with the old, higher role.
/// </summary>
public class ActiveUserMiddleware
{
    private readonly RequestDelegate _next;

    public ActiveUserMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, AppDbContext db)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var idText = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var tokenRole = context.User.FindFirst(ClaimTypes.Role)?.Value;

            UserRole? currentRole = null;

            if (int.TryParse(idText, out var id))
            {
                currentRole = await db.Users.AsNoTracking()
                    .Where(u => u.Id == id && u.IsActive)
                    .Select(u => (UserRole?)u.Role)
                    .FirstOrDefaultAsync(context.RequestAborted);
            }

            if (currentRole is null)
            {
                await RejectAsync(context, "الحساب ده مش مفعّل. كلّم مدير المنصة.");
                return;
            }

            if (!string.Equals(currentRole.Value.ToString(), tokenRole, StringComparison.Ordinal))
            {
                await RejectAsync(context, "صلاحيات حسابك اتغيّرت. سجّل دخول من جديد.");
                return;
            }
        }

        await _next(context);
    }

    private static async Task RejectAsync(HttpContext context, string message)
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        await context.Response.WriteAsJsonAsync(new Common.ApiError
        {
            Status = StatusCodes.Status401Unauthorized,
            Message = message,
            TraceId = context.TraceIdentifier
        });
    }
}
