using System.Text.RegularExpressions;
using Athar.Api.Common;
using Athar.Api.Data;
using Athar.Api.Models;
using Athar.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Controllers;

/// <summary>
/// The only way a stored photo is served. A photo of an approved missing-child report is public,
/// because that is the point of publishing the case. Every other photo, including a pending
/// report's and every found-child photo, is served only with a link the API signed for a
/// signed-in authority, so it never becomes a public address someone can keep.
/// </summary>
[ApiController]
[Route("api/photos")]
public class PhotosController : ControllerBase
{
    // What FileStorageService writes: a 32-character GUID and one of the image extensions.
    private static readonly Regex SafeName = new("^[a-f0-9]{32}\\.(jpg|jpeg|png|webp)$", RegexOptions.Compiled);

    private readonly AppDbContext _db;
    private readonly IPhotoUrlSigner _signer;
    private readonly StoragePaths _paths;

    public PhotosController(AppDbContext db, IPhotoUrlSigner signer, StoragePaths paths)
    {
        _db = db;
        _signer = signer;
        _paths = paths;
    }

    [HttpGet("{fileName}")]
    [AllowAnonymous]
    public async Task<IActionResult> Get(string fileName, [FromQuery] string? t, CancellationToken ct)
    {
        // Anything that is not exactly a stored photo name is answered the same way as a miss.
        if (!SafeName.IsMatch(fileName))
        {
            return NotFound();
        }

        var storedPath = $"uploads/{fileName}";
        var fullPath = Path.Combine(_paths.UploadsDirectory, fileName);

        if (!System.IO.File.Exists(fullPath))
        {
            return NotFound();
        }

        var signed = _signer.Validate(storedPath, t);

        if (!signed && !await IsPublicAsync(storedPath, ct))
        {
            return NotFound();
        }

        var contentType = Path.GetExtension(fileName).ToLowerInvariant() switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => "image/jpeg"
        };

        // A signed link is for one reader and expires, so it is never cached by a shared proxy.
        Response.Headers.CacheControl = signed ? "private, no-store" : "public, max-age=3600";
        Response.Headers["X-Content-Type-Options"] = "nosniff";

        return PhysicalFile(fullPath, contentType);
    }

    /// <summary>
    /// A photo is public only while its missing-child report is an open published case. A closed
    /// case keeps its record but loses its public photo: the child was found, and a link that was
    /// shared while the case was open would otherwise keep the picture on the open web for good.
    /// The authority still sees it through the signed link it gets on the case page.
    /// </summary>
    private Task<bool> IsPublicAsync(string storedPath, CancellationToken ct)
    {
        return _db.Reports.AsNoTracking().AnyAsync(
            r => r.Type == ReportType.Missing
                 && (r.Status == ReportStatus.Approved
                     || r.Status == ReportStatus.Matched)
                 && (r.PhotoPath == storedPath || (r.PhotoPathsJson != null && r.PhotoPathsJson.Contains(storedPath))),
            ct);
    }
}
