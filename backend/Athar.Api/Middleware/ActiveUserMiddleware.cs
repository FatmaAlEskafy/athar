using Athar.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Middleware;

/// <summary>
/// A token stays valid until it expires, so an account switched off by an admin would keep
/// working for up to eight hours. This checks the account on every authenticated request and
/// refuses it the moment it is off, which is what "disabled" has to mean.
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
            var idText = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(idText, out var id)
                || !await db.Users.AsNoTracking().AnyAsync(u => u.Id == id && u.IsActive, context.RequestAborted))
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                await context.Response.WriteAsJsonAsync(new Common.ApiError
                {
                    Status = StatusCodes.Status401Unauthorized,
                    Message = "الحساب ده مش مفعّل. كلّم مدير المنصة.",
                    TraceId = context.TraceIdentifier
                });
                return;
            }
        }

        await _next(context);
    }
}
