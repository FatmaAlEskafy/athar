using Athar.Api.Common;

namespace Athar.Api.Services;

public interface IFileStorageService
{
    Task<string> SaveAsync(IFormFile file, CancellationToken ct = default);
    void Delete(string? relativePath);
}

/// <summary>
/// Stores report photos on disk. They are served back by <c>/api/photos/{name}</c>, which decides
/// who may see them: a published case's photo is public, every other photo needs a signed link.
/// The folder comes from <see cref="StoragePaths"/>: by default <c>wwwroot/uploads</c> inside the
/// published site, so the photos survive a restart on a host with a persistent disk. That folder
/// sits under the static root, so the pipeline answers <c>/uploads</c> with 404 on purpose.
/// </summary>
public class FileStorageService : IFileStorageService
{
    public const long MaxBytes = 5 * 1024 * 1024;

    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
    private static readonly string[] AllowedContentTypes = { "image/jpeg", "image/png", "image/webp" };

    private readonly string _uploadFolder;

    public FileStorageService(StoragePaths paths)
    {
        _uploadFolder = paths.UploadsDirectory;
        Directory.CreateDirectory(_uploadFolder);
    }

    public async Task<string> SaveAsync(IFormFile file, CancellationToken ct = default)
    {
        if (file.Length == 0)
        {
            throw AppException.BadRequest("الملف فارغ.");
        }

        if (file.Length > MaxBytes)
        {
            throw AppException.BadRequest("حجم الصورة لازم يكون 5 ميجابايت أو أقل.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!AllowedExtensions.Contains(extension))
        {
            throw AppException.BadRequest("صيغة الصورة لازم تكون JPG أو PNG أو WebP.");
        }

        if (!AllowedContentTypes.Contains(file.ContentType.ToLowerInvariant()))
        {
            throw AppException.BadRequest("نوع الملف غير مدعوم.");
        }

        // The name and the declared type are what the browser claims, and a browser can claim
        // anything. Read the first bytes and require a real JPEG, PNG or WebP signature, so an
        // HTML or script file can never be stored under an image name and served back to a visitor.
        var header = new byte[12];
        int read;

        await using (var probe = file.OpenReadStream())
        {
            read = await probe.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);
        }

        if (!LooksLikeImage(header, read, extension))
        {
            throw AppException.BadRequest("الملف مش صورة صحيحة. ارفع صورة JPG أو PNG أو WebP.");
        }

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var fullPath = Path.Combine(_uploadFolder, fileName);

        await using var stream = File.Create(fullPath);
        await file.CopyToAsync(stream, ct);

        return $"uploads/{fileName}";
    }

    /// <summary>The first bytes of a real JPEG, PNG or WebP file.</summary>
    private static bool LooksLikeImage(ReadOnlySpan<byte> header, int length, string extension)
    {
        if (length < 12)
        {
            return false;
        }

        // JPEG: FF D8 FF
        if (header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
        {
            return extension is ".jpg" or ".jpeg";
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47
            && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A)
        {
            return extension == ".png";
        }

        // WebP: "RIFF" .... "WEBP"
        if (header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
            && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P')
        {
            return extension == ".webp";
        }

        return false;
    }

    public void Delete(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            return;
        }

        var fullPath = Path.Combine(_uploadFolder, Path.GetFileName(relativePath));

        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
    }
}
