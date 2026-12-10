using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;
using Athar.Api.Models;
using Microsoft.Extensions.Options;

namespace Athar.Api.Services;

/// <summary>
/// Turns a report's database id into an opaque public id for links such as
/// <c>/missing/{publicId}</c>, and back. Public links never carry the sequential database id,
/// so nobody can walk through the reports by changing a number in the address bar.
/// </summary>
public interface IPublicIdCodec
{
    string Encode(int id);

    bool TryDecode(string? publicId, out int id);
}

/// <summary>
/// Encrypts one 16-byte block (the id plus a fixed marker) with AES under a key derived from
/// the JWT signing key, then writes it as 22 URL-safe base64 characters. Decoding checks the
/// marker, so a made-up or edited public id is rejected instead of mapping to another report.
/// The public ids stay the same as long as <c>Jwt__Key</c> stays the same.
/// </summary>
public sealed class PublicIdCodec : IPublicIdCodec
{
    private const int BlockSize = 16;
    private const int EncodedLength = 22;

    // 12 bytes: fills the block after the 4-byte id.
    private static readonly byte[] Marker = Encoding.ASCII.GetBytes("ATHAR-PUBLIC");

    private readonly byte[] _key;

    public PublicIdCodec(IOptions<JwtOptions> options)
    {
        _key = SHA256.HashData(Encoding.UTF8.GetBytes("athar-public-id|" + options.Value.Key));
    }

    public string Encode(int id)
    {
        var block = new byte[BlockSize];
        BinaryPrimitives.WriteInt32LittleEndian(block, id);
        Marker.CopyTo(block, 4);

        using var aes = Aes.Create();
        aes.Key = _key;
        var cipher = aes.EncryptEcb(block, PaddingMode.None);

        return Convert.ToBase64String(cipher)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    public bool TryDecode(string? publicId, out int id)
    {
        id = 0;

        if (string.IsNullOrEmpty(publicId) || publicId.Length != EncodedLength)
        {
            return false;
        }

        foreach (var c in publicId)
        {
            if (!(char.IsAsciiLetterOrDigit(c) || c == '-' || c == '_'))
            {
                return false;
            }
        }

        byte[] cipher;

        try
        {
            cipher = Convert.FromBase64String(publicId.Replace('-', '+').Replace('_', '/') + "==");
        }
        catch (FormatException)
        {
            return false;
        }

        if (cipher.Length != BlockSize)
        {
            return false;
        }

        using var aes = Aes.Create();
        aes.Key = _key;
        var block = aes.DecryptEcb(cipher, PaddingMode.None);

        if (!CryptographicOperations.FixedTimeEquals(block.AsSpan(4), Marker))
        {
            return false;
        }

        id = BinaryPrimitives.ReadInt32LittleEndian(block);
        return id > 0;
    }
}
