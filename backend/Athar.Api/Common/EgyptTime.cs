namespace Athar.Api.Common;

/// <summary>
/// The platform serves Egypt only, so "today" means today in Egypt.
/// Comparing a date against the UTC date rejects a correct "today" between midnight and the
/// local offset (UTC+2, or UTC+3 while daylight saving is in effect), because UTC is still on
/// yesterday's date then. Falls back to UTC if the host has no time zone data.
/// </summary>
public static class EgyptTime
{
    private static readonly TimeZoneInfo Zone = ResolveZone();

    public static DateTime Today => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Zone).Date;

    private static TimeZoneInfo ResolveZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.Utc;
        }
        catch (InvalidTimeZoneException)
        {
            return TimeZoneInfo.Utc;
        }
    }
}
