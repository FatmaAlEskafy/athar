using System.ComponentModel.DataAnnotations;
using Athar.Api.Models;

namespace Athar.Api.DTOs;

/// <summary>One account as the admin list shows it. Never carries the password hash.</summary>
public class AdminUserDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public UserRole Role { get; set; }

    public string? PhoneNumber { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }
}

/// <summary>A new authority or admin account, created by an admin.</summary>
public class CreateAccountRequest
{
    [Required(ErrorMessage = "اكتب الاسم.")]
    [StringLength(120, MinimumLength = 3, ErrorMessage = "الاسم لازم يكون 3 حروف على الأقل.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب البريد الإلكتروني.")]
    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح.")]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب كلمة المرور.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "كلمة المرور لازم تكون 8 حروف على الأقل.")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).+$", ErrorMessage = "كلمة المرور لازم تحتوي على حرف ورقم.")]
    public string Password { get; set; } = string.Empty;

    /// <summary>Authority reviews reports; Admin does that and manages accounts.</summary>
    public UserRole Role { get; set; } = UserRole.Authority;

    [Phone(ErrorMessage = "رقم الموبايل غير صحيح.")]
    [StringLength(30)]
    public string? PhoneNumber { get; set; }
}

/// <summary>Turns an account on or off.</summary>
public class SetActiveRequest
{
    public bool IsActive { get; set; } = true;
}
