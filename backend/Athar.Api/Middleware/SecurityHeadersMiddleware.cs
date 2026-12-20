namespace Athar.Api.Middleware;

/// <summary>
/// Adds the browser security headers to every response, static files included.
/// The site serves photos that people upload, so the two that matter most here are
/// <c>X-Content-Type-Options: nosniff</c> (a file must never be re-read as HTML or a script,
/// whatever its name says) and <c>Content-Security-Policy</c> (nothing runs that the bundle
/// did not ship). <c>frame-ancestors 'none'</c> stops the authority pages being framed for
/// clickjacking.
/// </summary>
public class SecurityHeadersMiddleware
{
    /// <summary>
    /// self for scripts and API calls, plus the hashes of the two inline bits the Angular build
    /// ships (see <see cref="InlineScriptHashes"/>); inline styles because the build carries one
    /// inline style block for the Arabic font; the font files themselves come from Google Fonts.
    /// </summary>
    private const string ContentSecurityPolicyTemplate =
        "default-src 'self'; " +
        "script-src 'self' 'unsafe-hashes' {hashes}; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: blob:; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; " +
        "object-src 'none'; " +
        "base-uri 'self'; " +
        "form-action 'self'; " +
        "frame-ancestors 'none'";

    private readonly RequestDelegate _next;
    private readonly string _contentSecurityPolicy;

    public SecurityHeadersMiddleware(RequestDelegate next, IWebHostEnvironment environment)
    {
        _next = next;

        var indexFile = Path.Combine(environment.WebRootPath ?? string.Empty, "index.html");
        var hashes = string.Join(" ", InlineScriptHashes.FromIndexHtml(indexFile));
        _contentSecurityPolicy = ContentSecurityPolicyTemplate.Replace("{hashes}", hashes).TrimEnd();
    }

    public Task InvokeAsync(HttpContext context)
    {
        // The headers are written when the response starts, not here. ErrorHandlingMiddleware
        // clears the response before it writes an error body, which would wipe headers set up
        // front; set at start time they are on error answers as well.
        context.Response.OnStarting(() =>
        {
            ApplyHeaders(context);
            return Task.CompletedTask;
        });

        return _next(context);
    }

    private void ApplyHeaders(HttpContext context)
    {
        var headers = context.Response.Headers;

        headers["X-Content-Type-Options"] = "nosniff";
        headers["X-Frame-Options"] = "DENY";
        headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
        headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=(), payment=()";
        headers["Content-Security-Policy"] = _contentSecurityPolicy;
        headers["X-Permitted-Cross-Domain-Policies"] = "none";

        // Swagger UI and the JSON API are not meant to be framed or embedded anywhere either.
        headers["Cross-Origin-Opener-Policy"] = "same-origin";

        // API answers carry tokens, phone numbers and case details. Unless the action chose its own
        // caching (the photo endpoint does), neither the browser nor a proxy keeps a copy.
        if (context.Request.Path.StartsWithSegments("/api") && !headers.ContainsKey("Cache-Control"))
        {
            headers["Cache-Control"] = "no-store";
        }

        // Only meaningful over HTTPS, and only then should the browser remember it.
        if (context.Request.IsHttps)
        {
            headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
        }
    }
}
