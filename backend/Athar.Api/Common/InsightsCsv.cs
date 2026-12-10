using System.Globalization;
using System.Text;
using Athar.Api.DTOs;

namespace Athar.Api.Common;

/// <summary>
/// The dashboard numbers as a CSV a person can open in Excel and hand over.
/// Aggregates only: no reporter names, no phones, no child photos. The one child name that
/// appears is the oldest pending case, which the authority is already looking at.
/// </summary>
public static class InsightsCsv
{
    /// <summary>UTF-8 with a byte order mark, so Excel reads the Arabic instead of mojibake.</summary>
    private static readonly byte[] Bom = { 0xEF, 0xBB, 0xBF };

    public static byte[] Build(AuthorityInsightsDto data, DateTime nowInEgypt, string appName)
    {
        var csv = new StringBuilder();

        Row(csv, "تقرير منصة " + appName, string.Empty);
        Row(csv, "تاريخ التصدير", nowInEgypt.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture));
        Row(csv);

        Row(csv, "الأرقام العامة", string.Empty);
        Row(csv, "إجمالي البلاغات", data.TotalReports.ToString(CultureInfo.InvariantCulture));
        Row(csv, "بلاغات أطفال مفقودين", data.TotalMissing.ToString(CultureInfo.InvariantCulture));
        Row(csv, "بلاغات أطفال معثور عليهم", data.TotalFound.ToString(CultureInfo.InvariantCulture));
        Row(csv, "قرارات المراجعة", data.Decisions.ToString(CultureInfo.InvariantCulture));
        Row(csv, "بلاغات معتمدة", data.Approvals.ToString(CultureInfo.InvariantCulture));
        Row(csv, "بلاغات مرفوضة", data.Rejections.ToString(CultureInfo.InvariantCulture));
        Row(csv, "نسبة الاعتماد", Percent(data.ApprovalRate));
        Row(csv, "نسبة الرفض", Percent(data.RejectionRate));
        Row(csv, "زمن المراجعة الوسيط (ساعة)", Number(data.MedianReviewHours));
        Row(csv, "حالات مطابقة مؤكدة", data.MatchedPairs.ToString(CultureInfo.InvariantCulture));
        Row(csv, "نسبة المطابقة من بلاغات المفقودين", Percent(data.MatchRate));
        Row(csv);

        Row(csv, "الأسابيع", string.Empty);
        Row(csv, "الأسبوع", "مفقود", "معثور عليه", "الإجمالي");
        foreach (var week in data.Weekly)
        {
            Row(
                csv,
                week.WeekStart.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                week.Missing.ToString(CultureInfo.InvariantCulture),
                week.Found.ToString(CultureInfo.InvariantCulture),
                week.Total.ToString(CultureInfo.InvariantCulture));
        }

        Row(csv);

        Row(csv, "المحافظات", string.Empty);
        Row(csv, "المحافظة", "مفقود", "معثور عليه", "الإجمالي", "قيد المراجعة");
        foreach (var governorate in data.Governorates)
        {
            Row(
                csv,
                governorate.Governorate,
                governorate.Missing.ToString(CultureInfo.InvariantCulture),
                governorate.Found.ToString(CultureInfo.InvariantCulture),
                governorate.Total.ToString(CultureInfo.InvariantCulture),
                governorate.Pending.ToString(CultureInfo.InvariantCulture));
        }

        if (data.OldestPending is { } oldest)
        {
            Row(csv);
            Row(csv, "أقدم بلاغ قيد المراجعة", string.Empty);
            Row(csv, "رقم البلاغ", oldest.ReportNumber);
            Row(csv, "اسم الطفل", oldest.ChildName);
            Row(csv, "تاريخ التقديم", oldest.CreatedAt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
            Row(csv, "أيام الانتظار", oldest.DaysWaiting.ToString(CultureInfo.InvariantCulture));
        }

        var body = Encoding.UTF8.GetBytes(csv.ToString());
        var bytes = new byte[Bom.Length + body.Length];
        Bom.CopyTo(bytes, 0);
        body.CopyTo(bytes, Bom.Length);

        return bytes;
    }

    private static string Percent(double? value) =>
        value is null ? "-" : value.Value.ToString("0.#", CultureInfo.InvariantCulture) + "%";

    private static string Number(double? value) =>
        value is null ? "-" : value.Value.ToString("0.#", CultureInfo.InvariantCulture);

    private static void Row(StringBuilder csv, params string[] cells)
    {
        for (var i = 0; i < cells.Length; i++)
        {
            if (i > 0)
            {
                csv.Append(',');
            }

            csv.Append(Escape(cells[i]));
        }

        csv.Append("\r\n");
    }

    /// <summary>
    /// Quotes a cell, doubles its quotes, and defuses a value Excel would run as a formula.
    /// The child name on the oldest pending case is typed by a reporter, so it is not trusted.
    /// </summary>
    private static string Escape(string? value)
    {
        var text = value ?? string.Empty;

        if (text.Length > 0 && (text[0] is '=' or '+' or '-' or '@' or '\t' or '\r'))
        {
            text = "'" + text;
        }

        if (text.IndexOfAny(new[] { ',', '"', '\n', '\r' }) >= 0)
        {
            text = "\"" + text.Replace("\"", "\"\"") + "\"";
        }

        return text;
    }
}
