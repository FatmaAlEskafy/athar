using System.ComponentModel.DataAnnotations;

namespace Athar.Api.DTOs;

/// <summary>What the public lead form sends. No photo, no address, nothing a stranger should not hand over.</summary>
public class CreateLeadRequest
{
    /// <summary>
    /// Optional. Someone who leaves it blank still gets their lead read; the authority sees it
    /// without a name instead of under a label the sender never chose.
    /// </summary>
    [StringLength(120, ErrorMessage = "الاسم لازم يكون أقل من 120 حرف.")]
    public string? Name { get; set; }

    [Required(ErrorMessage = "اكتب رقم الموبايل.")]
    [Phone(ErrorMessage = "رقم الموبايل غير صحيح.")]
    [StringLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required(ErrorMessage = "اكتب اللي عايز تقوله عن الحالة.")]
    [StringLength(1000, MinimumLength = 10, ErrorMessage = "اكتب تفاصيل أكتر عن الحالة (10 حروف على الأقل).")]
    public string Note { get; set; } = string.Empty;
}

/// <summary>A lead as the authority sees it.</summary>
public class LeadDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string? Note { get; set; }

    public DateTime CreatedAt { get; set; }

    public bool IsHandled { get; set; }

    public DateTime? HandledAt { get; set; }
}

/// <summary>Marks a lead as done, or puts it back.</summary>
public class LeadHandledRequest
{
    public bool Handled { get; set; } = true;
}
