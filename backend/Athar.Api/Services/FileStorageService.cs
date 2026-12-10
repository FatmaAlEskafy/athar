using Athar.Api.Common;

namespace Athar.Api.Services;

public interface IFileStorageService
{
    Task<string> SaveAsync(IFormFile file, CancellationToken ct = default);
    void Delete(string? relativePath);
}

/// <summary>
/// Stores report photos on disk and serves them back through the API host at <c>/uploads</c>.
/// The folder comes from <see cref="StoragePaths"/>: by default <c>wwwroot/uploads</c> inside the
/// published site, so the photos survive a restart on a host with a persistent disk.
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

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var fullPath = Path.Combine(_uploadFolder, fileName);

        await using var stream = File.Create(fullPath);
        await file.CopyToAsync(stream, ct);

        return $"uploads/{fileName}";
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
