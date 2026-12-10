using System.Security.Cryptography;
using System.Text;
using Athar.Api.Models;
using Microsoft.Extensions.Options;

namespace Athar.Api.Services;

/// <summary>
/// Signs photo links so the authority can still see a photo that is not public yet.
/// A photo of an approved missing-child report is served to anyone who asks; every other photo
/// (pending, rejected, found-child) is only served when the request carries a link this class
/// signed, which the API only hands to a signed-in authority.
/// </summary>
public interface IPhotoUrlSigner
{
    /// <summary>A link to one stored photo, valid for <paramref name="lifetime"/>.</summary>
    string SignedUrl(string storedPath, TimeSpan? lifetime = null);

    /// <summary>True when the token in a photo link is this server's and has not expired.</summary>
    bool Validate(string storedPath, string? token);
}

public sealed class PhotoUrlSigner : IPhotoUrlSigner
{
    /// <summary>Long enough to read a case page, short enough that a copied link does not live on.</summary>
    public static readonly TimeSpan DefaultLifetime = TimeSpan.FromMinutes(30);

    private readonly byte[] _key;

    public PhotoUrlSigner(IOptions<JwtOptions> options)
    {
        // A key of its own, derived from the JWT key, so a photo link can never be turned into
        // a session token and the other way round.
        _key = SHA256.HashData(Encoding.UTF8.GetBytes("athar-photo-link|" + options.Value.Key));
    }

    public string SignedUrl(string storedPath, TimeSpan? lifetime = null)
    {
        var expires = DateTimeOffset.UtcNow.Add(lifetime ?? DefaultLifetime).ToUnixTimeSeconds();
        var fileName = FileNameOf(storedPath);
        return $"/api/photos/{fileName}?t={expires}.{Signature(fileName, expires)}";
    }

    public bool Validate(string storedPath, string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return false;
        }

        var parts = token.Split('.');

        if (parts.Length != 2 || !long.TryParse(parts[0], out var expires))
        {
            return false;
        }

        if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() > expires)
        {
            return false;
        }

        var expected = Signature(FileNameOf(storedPath), expires);
        return CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(expected),
            Encoding.ASCII.GetBytes(parts[1]));
    }

    private string Signature(string fileName, long expires)
    {
        var mac = HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes($"{fileName}|{expires}"));
        return Convert.ToBase64String(mac).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    /// <summary>The stored path is "uploads/ab12.jpg"; the URL and the signature use the bare name.</summary>
    public static string FileNameOf(string storedPath) =>
        Path.GetFileName(storedPath.Replace('\\', '/'));
}
