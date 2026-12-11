using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Athar.Api.Data;
using Athar.Api.Models;
using Athar.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Common;

/// <summary>The tags injected into index.html for one public case page.</summary>
public sealed record SharePreviewTags(string Title, string Tags);

/// <summary>
/// Link previews for a public case page. WhatsApp, Facebook and the other previews fetch the
/// page and read its meta tags without running JavaScript, so an Angular page gives them the
/// generic site card. The fallback handler asks this class for the tags of the requested case
/// and injects them into the same index.html the app boots from.
/// </summary>
public static class SharePreview
{
    public static async Task<SharePreviewTags?> TryBuildAsync(
        HttpRequest request,
        string publicId,
        AppDbContext db,
        IPublicIdCodec codec)
    {
        if (!codec.TryDecode(publicId, out var id))
        {
            return null;
        }

        var report = await db.Reports.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id
                                      && r.Type == ReportType.Missing
                                      && (r.Status == ReportStatus.Approved
                                          || r.Status == ReportStatus.Matched
                                          || r.Status == ReportStatus.Resolved));

        if (report is null)
        {
            return null;
        }

        var origin = $"{request.Scheme}://{request.Host}";
        var url = $"{origin}/missing/{Uri.EscapeDataString(publicId)}";
        // A closed case keeps a card, but the card carries no name, no age and no photo: the
        // child was found, and a preview that keeps naming them would outlive the case.
        if (report.Status == ReportStatus.Resolved)
        {
            var closedTitle = "حالة مغلقة · أثر";
            var closedNote = "هذه الحالة أُغلقت بعد العثور على الطفل. شكرًا لكل من ساعد.";
            var closed = new StringBuilder();
            closed.AppendLine($"<meta property=\"og:type\" content=\"article\" />");
            closed.AppendLine($"<meta property=\"og:site_name\" content=\"أثر\" />");
            closed.AppendLine($"<meta property=\"og:locale\" content=\"ar_EG\" />");
            closed.AppendLine($"<meta property=\"og:url\" content=\"{Escape(url)}\" />");
            closed.AppendLine($"<meta property=\"og:title\" content=\"{Escape(closedTitle)}\" />");
            closed.AppendLine($"<meta property=\"og:description\" content=\"{Escape(closedNote)}\" />");
            closed.AppendLine($"<meta name=\"twitter:card\" content=\"summary\" />");
            closed.AppendLine($"<meta name=\"twitter:title\" content=\"{Escape(closedTitle)}\" />");
            closed.AppendLine($"<meta name=\"twitter:description\" content=\"{Escape(closedNote)}\" />");

            return new SharePreviewTags(closedTitle, closed.ToString());
        }

        var title = $"طفل مفقود: {report.ChildName} · أثر";

        var age = AgeText(report);
        var description = age is null
            ? $"{report.ChildName} مفقود في {report.Governorate}. لو عندك أي معلومة اتصل بالشرطة على 122."
            : $"{report.ChildName}، {age}، مفقود في {report.Governorate}. لو عندك أي معلومة اتصل بالشرطة على 122.";

        var builder = new StringBuilder();
        builder.AppendLine("<meta property=\"og:type\" content=\"article\" />");
        builder.AppendLine("<meta property=\"og:site_name\" content=\"أثر\" />");
        builder.AppendLine("<meta property=\"og:locale\" content=\"ar_EG\" />");
        builder.AppendLine($"<meta property=\"og:title\" content=\"{Escape(title)}\" />");
        builder.AppendLine($"<meta property=\"og:description\" content=\"{Escape(description)}\" />");
        builder.AppendLine($"<meta property=\"og:url\" content=\"{Escape(url)}\" />");
        builder.AppendLine("<meta name=\"twitter:card\" content=\"summary_large_image\" />");
        builder.AppendLine($"<meta name=\"twitter:title\" content=\"{Escape(title)}\" />");
        builder.AppendLine($"<meta name=\"twitter:description\" content=\"{Escape(description)}\" />");

        if (PhotoPath(report) is { } photoPath)
        {
            var image = $"{origin}/api/photos/{PhotoUrlSigner.FileNameOf(photoPath)}";
            builder.AppendLine($"<meta property=\"og:image\" content=\"{Escape(image)}\" />");
            builder.AppendLine($"<meta property=\"og:image:alt\" content=\"{Escape("صورة " + report.ChildName)}\" />");
            builder.AppendLine($"<meta name=\"twitter:image\" content=\"{Escape(image)}\" />");
        }

        return new SharePreviewTags(title, builder.ToString());
    }

    /// <summary>Puts the case title and tags into the index.html the app boots from.</summary>
    public static string Inject(string html, SharePreviewTags preview)
    {
        var withTitle = Regex.Replace(
            html,
            "<title>.*?</title>",
            $"<title>{Escape(preview.Title)}</title>",
            RegexOptions.Singleline | RegexOptions.IgnoreCase);

        var head = withTitle.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);

        return head < 0 ? withTitle : withTitle.Insert(head, preview.Tags + "  ");
    }

    private static string? AgeText(Report report)
    {
        if (report.Age is int age)
        {
            return $"{age} سنة";
        }

        if (report.BirthYear is int year)
        {
            return $"{Math.Max(0, EgyptTime.Today.Year - year)} سنة";
        }

        return null;
    }

    private static string? PhotoPath(Report report)
    {
        var paths = ReportMapper.PhotoPaths(report);
        return paths.Count > 0 ? paths[0].Replace('\\', '/') : null;
    }

    private static string Escape(string value) => WebUtility.HtmlEncode(value);
}
