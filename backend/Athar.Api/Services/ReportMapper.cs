using Athar.Api.DTOs;
using Athar.Api.Models;

namespace Athar.Api.Services;

public static class ReportMapper
{
    /// <param name="includeReporter">Reporter contact details are only for the authority and admin.</param>
    public static ReportDto ToDto(Report report, bool includeReporter)
    {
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
            PhotoUrl = string.IsNullOrWhiteSpace(report.PhotoPath)
                ? null
                : "/" + report.PhotoPath.Replace('\\', '/'),
            Status = report.Status,
            ReviewNote = report.ReviewNote,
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
}
