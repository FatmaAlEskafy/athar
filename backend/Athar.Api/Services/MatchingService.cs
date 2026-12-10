using System.Text;
using Athar.Api.Data;
using Athar.Api.DTOs;
using Athar.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Services;

public interface IMatchingService
{
    /// <summary>Ranks the reports of the opposite type that look like this one.</summary>
    Task<List<MatchCandidateDto>> FindCandidatesAsync(Report report, CancellationToken ct = default);

    /// <summary>
    /// The report that looks most like this one among reports of the same type, when the score
    /// is high enough that it is probably the same case submitted twice.
    /// </summary>
    Task<MatchCandidateDto?> FindLikelyDuplicateAsync(Report report, CancellationToken ct = default);
}

/// <summary>
/// The smart matching: a weighted score from 0 to 100 between a missing report and a found report.
/// It only suggests candidates; the competent authority decides.
/// </summary>
public class MatchingService : IMatchingService
{
    private const int AgeWeight = 25;
    private const int GenderWeight = 10;
    private const int GovernorateWeight = 18;
    private const int AreaWeight = 12;
    private const int DateWeight = 20;
    private const int TextWeight = 15;

    /// <summary>
    /// Same-type reports score high by nature (same governorate and area alone is 30 points),
    /// so the duplicate flag waits for most of the signals to line up.
    /// </summary>
    public const int DuplicateThreshold = 70;

    private static readonly HashSet<string> StopWords = new(StringComparer.Ordinal)
    {
        "في", "من", "على", "عن", "الى", "إلى", "مع", "و", "او", "أو", "ال", "كان", "كانت",
        "هو", "هي", "ثم", "قد", "ما", "لا", "ان", "أن", "إن", "به", "بها", "له", "لها"
    };

    private readonly AppDbContext _db;

    private readonly IPhotoUrlSigner _photoSigner;

    public MatchingService(AppDbContext db, IPhotoUrlSigner photoSigner)
    {
        _db = db;
        _photoSigner = photoSigner;
    }

    public async Task<List<MatchCandidateDto>> FindCandidatesAsync(Report report, CancellationToken ct = default)
    {
        var oppositeType = report.Type == ReportType.Missing ? ReportType.Found : ReportType.Missing;

        var candidates = await _db.Reports
            .AsNoTracking()
            .Where(r => r.Id != report.Id
                        && r.Type == oppositeType
                        // Any report still in play: a found-child report that was just
                        // submitted (Pending) can already be the match for an older case.
                        // One that is already matched to another case is not.
                        && r.Status != ReportStatus.Rejected
                        && r.MatchedReportId == null)
            .ToListAsync(ct);

        return candidates
            .Select(candidate => Score(report, candidate))
            .Where(result => result.Score > 0)
            .OrderByDescending(result => result.Score)
            .Take(10)
            .ToList();
    }

    public async Task<MatchCandidateDto?> FindLikelyDuplicateAsync(Report report, CancellationToken ct = default)
    {
        var sameType = await _db.Reports
            .AsNoTracking()
            .Where(r => r.Id != report.Id
                        && r.Type == report.Type
                        && r.Status != ReportStatus.Rejected)
            .ToListAsync(ct);

        var best = sameType
            .Select(candidate => Score(report, candidate))
            .Where(result => result.Score >= DuplicateThreshold)
            .OrderByDescending(result => result.Score)
            .FirstOrDefault();

        return best;
    }

    private MatchCandidateDto Score(Report subject, Report candidate)
    {
        var reasons = new List<MatchReasonDto>();
        var total = 0;

        // 1. Age proximity
        var ageA = ResolveAge(subject);
        var ageB = ResolveAge(candidate);

        if (ageA is not null && ageB is not null)
        {
            var difference = Math.Abs(ageA.Value - ageB.Value);
            var points = difference switch
            {
                0 => AgeWeight,
                1 => 20,
                2 => 13,
                3 => 7,
                _ => 0
            };

            if (points > 0)
            {
                reasons.Add(new MatchReasonDto { Label = "تقارب العمر", Points = points, MaxPoints = AgeWeight });
            }

            total += points;
        }

        // 2. Gender
        if (subject.Gender != Gender.Unknown && candidate.Gender != Gender.Unknown)
        {
            if (subject.Gender == candidate.Gender)
            {
                reasons.Add(new MatchReasonDto { Label = "النوع متطابق", Points = GenderWeight, MaxPoints = GenderWeight });
                total += GenderWeight;
            }
        }
        else
        {
            var neutral = GenderWeight / 2;
            reasons.Add(new MatchReasonDto { Label = "النوع غير محدد", Points = neutral, MaxPoints = GenderWeight });
            total += neutral;
        }

        // 3. Governorate
        if (SameText(subject.Governorate, candidate.Governorate))
        {
            reasons.Add(new MatchReasonDto { Label = "نفس المحافظة", Points = GovernorateWeight, MaxPoints = GovernorateWeight });
            total += GovernorateWeight;
        }

        // 4. Area
        if (SameText(subject.Area, candidate.Area))
        {
            reasons.Add(new MatchReasonDto { Label = "نفس المنطقة", Points = AreaWeight, MaxPoints = AreaWeight });
            total += AreaWeight;
        }

        // 5. Date proximity
        var days = Math.Abs((subject.IncidentDate.Date - candidate.IncidentDate.Date).TotalDays);
        var datePoints = days switch
        {
            <= 0 => DateWeight,
            <= 1 => 17,
            <= 3 => 13,
            <= 7 => 9,
            <= 30 => 4,
            _ => 0
        };

        if (datePoints > 0)
        {
            reasons.Add(new MatchReasonDto { Label = "قرب تاريخ الواقعة", Points = datePoints, MaxPoints = DateWeight });
            total += datePoints;
        }

        // 6. Description similarity
        var similarity = TextSimilarity(
            $"{subject.Description} {subject.Clothing}",
            $"{candidate.Description} {candidate.Clothing}");

        var textPoints = (int)Math.Round(similarity * TextWeight);

        if (textPoints > 0)
        {
            reasons.Add(new MatchReasonDto { Label = "تشابه الوصف", Points = textPoints, MaxPoints = TextWeight });
            total += textPoints;
        }

        return new MatchCandidateDto
        {
            Report = ReportMapper.ToDto(candidate, includeReporter: true, _photoSigner),
            Score = Math.Clamp(total, 0, 100),
            Reasons = reasons
        };
    }

    private static int? ResolveAge(Report report)
    {
        if (report.Age is not null)
        {
            return report.Age;
        }

        if (report.BirthYear is not null)
        {
            var age = DateTime.UtcNow.Year - report.BirthYear.Value;
            return age is >= 0 and <= 18 ? age : null;
        }

        return null;
    }

    private static bool SameText(string? left, string? right)
    {
        if (string.IsNullOrWhiteSpace(left) || string.IsNullOrWhiteSpace(right))
        {
            return false;
        }

        return string.Equals(Normalize(left), Normalize(right), StringComparison.Ordinal);
    }

    private static double TextSimilarity(string? left, string? right)
    {
        var first = Tokenize(left);
        var second = Tokenize(right);

        if (first.Count == 0 || second.Count == 0)
        {
            return 0;
        }

        var intersection = first.Intersect(second).Count();
        var union = first.Union(second).Count();

        return union == 0 ? 0 : (double)intersection / union;
    }

    private static HashSet<string> Tokenize(string? text)
    {
        var words = new HashSet<string>(StringComparer.Ordinal);

        if (string.IsNullOrWhiteSpace(text))
        {
            return words;
        }

        foreach (var raw in text.Split(new[] { ' ', '\n', '\r', '\t', '،', '.', ',', ';', ':', '!', '?', '-', '(', ')' },
                     StringSplitOptions.RemoveEmptyEntries))
        {
            var word = Normalize(raw);

            if (word.Length > 1 && !StopWords.Contains(word))
            {
                words.Add(word);
            }
        }

        return words;
    }

    /// <summary>Folds the letter variants that Arabic writers mix (أ إ آ -> ا, ى -> ي, ة -> ه) and drops diacritics.</summary>
    private static string Normalize(string value)
    {
        var builder = new StringBuilder(value.Length);

        foreach (var character in value)
        {
            if (character is >= '\u064B' and <= '\u0652')
            {
                continue;
            }

            builder.Append(character switch
            {
                'أ' or 'إ' or 'آ' or 'ٱ' => 'ا',
                'ى' => 'ي',
                'ة' => 'ه',
                'ؤ' => 'و',
                'ئ' => 'ي',
                _ => character
            });
        }

        return builder.ToString().Trim();
    }
}
