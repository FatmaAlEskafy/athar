using Athar.Api.Common;
using Athar.Api.Data;
using Athar.Api.DTOs;
using Athar.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<UserDto> GetCurrentUserAsync(int userId, CancellationToken ct = default);
}

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _hasher;
    private readonly ITokenService _tokens;
    private readonly ILoginAttemptTracker _attempts;
    private readonly ILogger<AuthService> _logger;

    // Verified against when the email has no account, so "no such account" costs the same time as
    // "wrong password" and the response time cannot be used to tell which emails are registered.
    private static string? _decoyHash;

    public AuthService(
        AppDbContext db,
        IPasswordHasher<User> hasher,
        ITokenService tokens,
        ILoginAttemptTracker attempts,
        ILogger<AuthService> logger)
    {
        _db = db;
        _hasher = hasher;
        _tokens = tokens;
        _attempts = attempts;
        _logger = logger;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        PasswordPolicy.Validate(request.Password, email, staff: false);

        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
        {
            throw AppException.Conflict("يوجد حساب مسجل بهذا البريد الإلكتروني.");
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim(),
            // Public sign-up always creates a reporter. Authority and admin accounts are created by the admin.
            Role = UserRole.Reporter,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return BuildResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        // A locked account is refused before any password is checked, the right one included.
        if (_attempts.IsLockedOut(email, out var retryAfter))
        {
            var minutes = Math.Max(1, (int)Math.Ceiling(retryAfter.TotalMinutes));
            throw AppException.TooManyRequests($"المحاولات كترت. جرّب تاني بعد {minutes} دقيقة.");
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        // The hash is always verified, against a decoy when the account does not exist.
        var storedHash = user?.PasswordHash
                         ?? (_decoyHash ??= _hasher.HashPassword(new User(), "decoy-password-that-is-never-accepted"));
        var verification = _hasher.VerifyHashedPassword(user ?? new User(), storedHash, request.Password);

        if (user is null || verification == PasswordVerificationResult.Failed)
        {
            RecordFailedSignIn(email);
            throw AppException.Unauthorized("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        }

        _attempts.Reset(email);

        if (!user.IsActive)
        {
            throw AppException.Forbidden("هذا الحساب موقوف.");
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _hasher.HashPassword(user, request.Password);
        }

        user.LastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return BuildResponse(user);
    }

    public async Task<UserDto> GetCurrentUserAsync(int userId, CancellationToken ct = default)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw AppException.NotFound("الحساب غير موجود.");

        return ToDto(user);
    }

    private void RecordFailedSignIn(string email)
    {
        var failures = _attempts.RecordFailure(email);

        // One line when the lock closes, so a guessing run shows up in the log. No email, no password.
        if (failures == LoginAttemptTracker.MaxFailures)
        {
            _logger.LogWarning(
                "An account was locked for {Minutes} minutes after {Failures} failed sign-ins.",
                LoginAttemptTracker.LockDuration.TotalMinutes,
                failures);
        }
    }

    private AuthResponse BuildResponse(User user)
    {
        var (token, expiresAt) = _tokens.CreateToken(user);

        return new AuthResponse
        {
            Token = token,
            ExpiresAtUtc = expiresAt,
            User = ToDto(user)
        };
    }

    private static UserDto ToDto(User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        PhoneNumber = user.PhoneNumber,
        CreatedAt = user.CreatedAt
    };
}
