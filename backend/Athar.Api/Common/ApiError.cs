namespace Athar.Api.Common;

/// <summary>One predictable error body for the whole API, so the Angular side can always read <c>message</c>.</summary>
public class ApiError
{
    public int Status { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? TraceId { get; set; }
    public IDictionary<string, string[]>? Errors { get; set; }
}
