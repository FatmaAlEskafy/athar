using System.Text.Json;
using Athar.Api.DTOs;
using Athar.Api.Models;

namespace Athar.Api.Services;

public static class ReportMapper
{
    /// <param name="includeReporter">Reporter contact details are only for the authority and admin.</param>
    /// <param name="photos">
    /// Signs photo links for the authority. Without it the plain public link is returned, which
    /// the API only serves for a published report.
    /// </param>
    public static ReportDto ToDto(Report report, bool includeReporter, IPhotoUrlSigner? photos = null)
    {
        var photoUrls = PhotoUrls(report, photos);

        var dto = new ReportDto
        {
            Id = report.Id,
            ReportNumber = report.ReportNumber,
            Type = report.Type,
            ChildName = report.ChildName,
            Age = report.Age,
            BirthYear = report.BirthYear,
            Gender = report.Gender,
            Governorate = report.Governorate,
            Area = report.Area,
            IncidentDate = report.IncidentDate,
            IncidentTime = report.IncidentTime,
            Description = report.Description,
            Clothing = report.Clothing,
            PhotoUrls = photoUrls,
            PhotoUrl = photoUrls.FirstOrDefault(),
            Status = report.Status,
            ReviewNote = report.ReviewNote,
            MatchedReportId = report.MatchedReportId,
            MatchedAt = report.MatchedAt,
            DuplicateOfReportId = report.DuplicateOfReportId,
            DuplicateScore = report.DuplicateScore,
            CreatedAt = report.CreatedAt,
            ReviewedAt = report.ReviewedAt
        };

        if (includeReporter)
        {
            dto.ReporterName = report.ReporterName;
            dto.ReporterPhone = report.ReporterPhone;
            dto.ReporterRelation = report.ReporterRelation;
        }

        return dto;
    }

    /// <summary>
    /// What anyone on the internet may see about an approved missing-child report:
    /// name, age, governorate, the date the child went missing, and the photo. Nothing else.
    /// </summary>
    public static PublicReportDto ToPublicDto(Report report, IPublicIdCodec publicIds)
    {
        // A closed case (child found) stays in the public list as «حالة مغلقة»:
        // age and governorate only, without the child's name or photo, and no public page.
        var closed = report.Status == ReportStatus.Resolved;

        return new PublicReportDto
        {
            PublicId = publicIds.Encode(report.Id),
            ChildName = closed ? string.Empty : report.ChildName,
            Age = report.Age ?? (report.BirthYear is int year ? Math.Max(0, DateTime.UtcNow.Year - year) : null),
            Governorate = report.Governorate,
            IncidentDate = report.IncidentDate,
            PhotoUrls = closed ? new List<string>() : PhotoUrls(report),
            PhotoUrl = closed ? null : PhotoUrls(report).FirstOrDefault(),
            Status = report.Status
        };
    }

    /// <summary>
    /// Every stored photo as a path the browser can request, through the photos endpoint.
    /// Rows written before PhotoPathsJson existed have only PhotoPath, so that one is used when
    /// the list is empty. Pass a signer for the authority so unpublished photos stay reachable
    /// for the people reviewing them.
    /// </summary>
    public static List<string> PhotoUrls(Report report, IPhotoUrlSigner? photos = null)
    {
        return PhotoPaths(report)
            .Select(path => photos is null
                ? $"/api/photos/{PhotoUrlSigner.FileNameOf(path)}"
                : photos.SignedUrl(path))
            .ToList();
    }

    /// <summary>The stored relative paths, without the leading slash, first photo first.</summary>
    public static List<string> PhotoPaths(Report report)
    {
        var paths = new List<string>();

        if (!string.IsNullOrWhiteSpace(report.PhotoPathsJson))
        {
            try
            {
                paths.AddRange(JsonSerializer.Deserialize<List<string>>(report.PhotoPathsJson) ?? new List<string>());
            }
            catch (JsonException)
            {
                // A corrupt list must not break the report: fall back to PhotoPath below.
            }
        }

        if (paths.Count == 0 && !string.IsNullOrWhiteSpace(report.PhotoPath))
        {
            paths.Add(report.PhotoPath);
        }

        return paths;
    }
}
