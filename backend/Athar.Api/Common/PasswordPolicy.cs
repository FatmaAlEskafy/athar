namespace Athar.Api.Common;

/// <summary>
/// Rules a new password must pass on top of the length and letter-plus-digit checks on the
/// request models. Staff accounts (Authority and Admin) can read every report and the reporters'
/// phone numbers, so they get a longer minimum than a public reporter account.
/// </summary>
public static class PasswordPolicy
{
    public const int MinimumLength = 8;
    public const int StaffMinimumLength = 12;

    /// <summary>
    /// The passwords people try first, plus the demo passwords printed in the README, so nobody
    /// can set one of those back on a real account.
    /// </summary>
    private static readonly HashSet<string> CommonPasswords = new(StringComparer.OrdinalIgnoreCase)
    {
        "password", "password1", "password123", "passw0rd", "p@ssw0rd", "p@ssword1", "p@ssword123",
        "12345678", "123456789", "1234567890", "123456789a", "1q2w3e4r", "qwerty123", "qwertyuiop",
        "abc12345", "abcd1234", "iloveyou1", "welcome1", "welcome123", "letmein123", "monkey123",
        "admin123", "admin@123", "authority@123", "reporter@123", "athar123", "athar@123", "athar2026"
    };

    /// <summary>Throws a 400 with a readable message when the password is too weak.</summary>
    public static void Validate(string password, string email, bool staff)
    {
        var minimum = staff ? StaffMinimumLength : MinimumLength;

        if (password.Length < minimum)
        {
            throw AppException.BadRequest($"كلمة المرور لازم تكون {minimum} حرف على الأقل.");
        }

        if (CommonPasswords.Contains(password))
        {
            throw AppException.BadRequest("كلمة المرور دي شائعة وسهل تخمينها. اختار كلمة تانية.");
        }

        if (password.Distinct().Count() < 5)
        {
            throw AppException.BadRequest("كلمة المرور فيها تكرار كتير. اختار كلمة أقوى.");
        }

        var localPart = email.Split('@')[0];

        if (localPart.Length >= 4 && password.Contains(localPart, StringComparison.OrdinalIgnoreCase))
        {
            throw AppException.BadRequest("كلمة المرور مينفعش تحتوي على جزء من بريدك الإلكتروني.");
        }
    }
}
