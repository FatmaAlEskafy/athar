using Athar.Api.Common;
using Athar.Api.Data;
using Athar.Api.DTOs;
using Athar.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Services;

public interface IAccountService
{
    Task<List<AdminUserDto>> GetUsersAsync(CancellationToken ct = default);

    Task<AdminUserDto> CreateAsync(CreateAccountRequest request, CancellationToken ct = default);

    Task<AdminUserDto> SetActiveAsync(int id, bool isActive, int actingUserId, CancellationToken ct = default);
}

/// <summary>
/// Account management for the admin role: who has an authority account and whether it still works.
/// A reviewer (Authority) cannot reach any of this; only Admin can.
/// </summary>
public class AccountService : IAccountService
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _hasher;

    public AccountService(AppDbContext db, IPasswordHasher<User> hasher)
    {
        _db = db;
        _hasher = hasher;
    }

    public async Task<List<AdminUserDto>> GetUsersAsync(CancellationToken ct = default)
    {
        var users = await _db.Users.AsNoTracking()
            .OrderBy(u => u.Role)
            .ThenBy(u => u.FullName)
            .ToListAsync(ct);

        return users.Select(Map).ToList();
    }

    public async Task<AdminUserDto> CreateAsync(CreateAccountRequest request, CancellationToken ct = default)
    {
        // Public sign-up makes reporters. This endpoint exists for the two staff roles only, so an
        // admin cannot quietly hand out a reporter account that the public form would refuse.
        if (request.Role is not (UserRole.Authority or UserRole.Admin))
        {
            throw AppException.BadRequest("الحساب هنا لازم يكون «جهة مختصة» أو «مدير».");
        }

        var email = request.Email.Trim().ToLowerInvariant();

        // Staff accounts see every report and every reporter's phone, so they need a longer password.
        PasswordPolicy.Validate(request.Password, email, staff: true);

        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
        {
            throw AppException.Conflict("يوجد حساب مسجل بهذا البريد الإلكتروني.");
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim(),
            Role = request.Role,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return Map(user);
    }

    public async Task<AdminUserDto> SetActiveAsync(int id, bool isActive, int actingUserId, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);

        if (user is null)
        {
            throw AppException.NotFound("الحساب غير موجود.");
        }

        // An admin switching their own account off would lock the last way in, so it is refused.
        if (user.Id == actingUserId && !isActive)
        {
            throw AppException.BadRequest("مش ممكن تقفل حسابك أنت.");
        }

        user.IsActive = isActive;
        await _db.SaveChangesAsync(ct);

        return Map(user);
    }

    private static AdminUserDto Map(User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        PhoneNumber = user.PhoneNumber,
        IsActive = user.IsActive,

        // Stored as UTC; the Z keeps the browser on Cairo time.
        CreatedAt = DateTime.SpecifyKind(user.CreatedAt, DateTimeKind.Utc),
        LastLoginAt = user.LastLoginAt is null ? null : DateTime.SpecifyKind(user.LastLoginAt.Value, DateTimeKind.Utc)
    };
}
