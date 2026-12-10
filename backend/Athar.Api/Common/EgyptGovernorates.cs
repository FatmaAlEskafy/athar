namespace Athar.Api.Common;

/// <summary>
/// The 27 governorates, in the same order the report form offers them.
/// Kept here so the authority dashboard and the map can show a row for every governorate,
/// including the ones with no reports yet.
/// </summary>
public static class EgyptGovernorates
{
    public static readonly string[] All =
    {
        "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الدقهلية", "الشرقية", "الغربية",
        "المنوفية", "البحيرة", "كفر الشيخ", "دمياط", "بورسعيد", "الإسماعيلية", "السويس",
        "شمال سيناء", "جنوب سيناء", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج",
        "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح"
    };
}
