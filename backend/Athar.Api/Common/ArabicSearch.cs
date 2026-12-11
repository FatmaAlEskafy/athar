using System.Text;

namespace Athar.Api.Common;

/// <summary>
/// The spellings of one Arabic search term that should count as the same word.
/// People type «احمد» for «أحمد», «فاطمه» for «فاطمة» and «مصطفي» for «مصطفى»,
/// so a term is matched against every common spelling of it instead of exactly what was typed.
/// </summary>
public static class ArabicSearch
{
    /// <summary>Enough spellings for a normal name; keeps the SQL short.</summary>
    private const int MaxVariants = 24;

    /// <summary>
    /// The term in its plain form, plus every combination of the hamza / taa marbuta / alef maqsura
    /// spellings that fit under <see cref="MaxVariants"/>. A name can carry more than one of them
    /// («أمينة» is both), so the positions are combined rather than varied one at a time.
    /// </summary>
    public static IReadOnlyList<string> Variants(string term)
    {
        var plain = Plain(term);

        if (plain.Length == 0)
        {
            return Array.Empty<string>();
        }

        var variants = new List<string> { plain };

        for (var i = 0; i < plain.Length; i++)
        {
            var alternatives = Alternatives(plain[i]).ToList();

            if (alternatives.Count == 0)
            {
                continue;
            }

            alternatives.Insert(0, plain[i]);

            // Skipped when it would blow up the number of patterns: the remaining letters stay plain.
            if (variants.Count * alternatives.Count > MaxVariants)
            {
                continue;
            }

            variants = variants
                .SelectMany(v => alternatives.Select(a => string.Concat(v.AsSpan(0, i), a.ToString(), v.AsSpan(i + 1))))
                .ToList();
        }

        return variants;
    }

    /// <summary>The term with every letter written in its plain form.</summary>
    public static string Plain(string term)
    {
        var builder = new StringBuilder(term.Length);

        foreach (var ch in term)
        {
            switch (ch)
            {
                // أ إ آ ا
                case '\u0623':
                case '\u0625':
                case '\u0622':
                case '\u0627':
                    builder.Append('\u0627');
                    break;
                // ة ه
                case '\u0629':
                case '\u0647':
                    builder.Append('\u0647');
                    break;
                // ى ي
                case '\u0649':
                case '\u064A':
                    builder.Append('\u064A');
                    break;
                // Tashkeel and tatweel carry no meaning for a search.
                case >= '\u064B' and <= '\u0652':
                case '\u0640':
                    break;
                default:
                    builder.Append(char.ToLowerInvariant(ch));
                    break;
            }
        }

        return builder.ToString();
    }

    /// <summary>The other letters that are commonly written for this one.</summary>
    private static IEnumerable<char> Alternatives(char plain) => plain switch
    {
        '\u0627' => new[] { '\u0623', '\u0625', '\u0622' }, // ا ← أ إ آ
        '\u0647' => new[] { '\u0629' },                     // ه ← ة
        '\u064A' => new[] { '\u0649' },                     // ي ← ى
        _ => Array.Empty<char>()
    };
}
