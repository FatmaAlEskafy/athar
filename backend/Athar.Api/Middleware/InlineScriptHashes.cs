using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Athar.Api.Middleware;

/// <summary>
/// The Angular build ships two inline bits in index.html: a small theme script that runs before
/// the first paint, and one <c>onload</c> attribute that switches an async stylesheet on. A strict
/// Content-Security-Policy blocks both unless it names their hashes, so the hashes are read from
/// the actual file at startup. Nothing else may run inline.
/// </summary>
public static class InlineScriptHashes
{
    public static IReadOnlyList<string> FromIndexHtml(string? indexPath)
    {
        if (string.IsNullOrWhiteSpace(indexPath) || !File.Exists(indexPath))
        {
            return Array.Empty<string>();
        }

        var html = File.ReadAllText(indexPath);
        var hashes = new List<string>();

        // <script> tags without a src: the body itself is what the browser hashes.
        foreach (Match match in Regex.Matches(
                     html,
                     @"<script(?![^>]*\bsrc\s*=)[^>]*>(.*?)</script>",
                     RegexOptions.Singleline | RegexOptions.IgnoreCase))
        {
            hashes.Add(Hash(match.Groups[1].Value));
        }

        // Inline event handlers such as onload="this.media='all'": the attribute value is hashed.
        foreach (Match match in Regex.Matches(
                     html,
                     @"\son[a-z]+\s*=\s*""([^""]*)""",
                     RegexOptions.IgnoreCase))
        {
            hashes.Add(Hash(match.Groups[1].Value));
        }

        return hashes.Distinct().ToList();
    }

    private static string Hash(string value) =>
        "'sha256-" + Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(value))) + "'";
}
