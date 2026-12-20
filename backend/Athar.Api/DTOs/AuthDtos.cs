using System.ComponentModel.DataAnnotations;
using Athar.Api.Models;

namespace Athar.Api.DTOs;

public class RegisterRequest
{
    [Required(ErrorMessage = "اكتب اسمك.")]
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

    [Phone(ErrorMessage = "رقم الموبايل غير صحيح.")]
    [StringLength(30)]
    public string? PhoneNumber { get; set; }
}

public class LoginRequest
{
    [Required(ErrorMessage = "اكتب البريد الإلكتروني.")]
    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح.")]
    [StringLength(200, ErrorMessage = "البريد الإلكتروني طويل أكتر من اللازم.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب كلمة المرور.")]
    [StringLength(128, ErrorMessage = "كلمة المرور طويلة أكتر من اللازم.")]
    public string Password { get; set; } = string.Empty;
}

public class UserDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public string? PhoneNumber { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAtUtc { get; set; }
    public UserDto User { get; set; } = new();
}
