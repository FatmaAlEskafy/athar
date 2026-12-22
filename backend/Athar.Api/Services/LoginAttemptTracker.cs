using System.Collections.Concurrent;

namespace Athar.Api.Services;

/// <summary>
/// Counts failed sign-ins per account. The login rate limit counts per network address, which a
/// script spread over many addresses walks around; this one counts per email, so the account
/// itself stops answering after a few wrong passwords whoever is asking.
/// </summary>
public interface ILoginAttemptTracker
{
    /// <summary>True while the account is locked. <paramref name="retryAfter"/> is how long is left.</summary>
    bool IsLockedOut(string email, out TimeSpan retryAfter);

    /// <summary>Records one wrong password and returns how many failures are now counted.</summary>
    int RecordFailure(string email);

    /// <summary>Forgets the failures after a successful sign-in.</summary>
    void Reset(string email);
}

/// <summary>
/// Kept in memory on purpose: the app is one process on one SQLite file, so there is nothing to
/// share, and a restart clearing the counters only gives an attacker a fresh few tries.
/// An email that does not exist is counted too, so "locked" does not reveal which emails are real.
/// </summary>
public sealed class LoginAttemptTracker : ILoginAttemptTracker
{
    public const int MaxFailures = 10;

    public static readonly TimeSpan LockDuration = TimeSpan.FromMinutes(15);

    /// <summary>Failures older than this no longer count towards the limit.</summary>
    private static readonly TimeSpan FailureWindow = TimeSpan.FromMinutes(15);

    /// <summary>Upper bound on tracked emails, so a flood of made-up addresses cannot grow memory without end.</summary>
    private const int MaxTrackedAccounts = 10_000;

    private sealed class Entry
    {
        public int Failures;
        public DateTime FirstFailureUtc;
        public DateTime? LockedUntilUtc;
    }

    private readonly ConcurrentDictionary<string, Entry> _entries = new();

    public bool IsLockedOut(string email, out TimeSpan retryAfter)
    {
        retryAfter = TimeSpan.Zero;

        if (!_entries.TryGetValue(Normalize(email), out var entry))
        {
            return false;
        }

        var now = DateTime.UtcNow;

        lock (entry)
        {
            if (entry.LockedUntilUtc is { } until && until > now)
            {
                retryAfter = until - now;
                return true;
            }

            return false;
        }
    }

    public int RecordFailure(string email)
    {
        var key = Normalize(email);
        var now = DateTime.UtcNow;

        if (_entries.Count >= MaxTrackedAccounts)
        {
            Prune(now);

            if (_entries.Count >= MaxTrackedAccounts && !_entries.ContainsKey(key))
            {
                return 0;
            }
        }

        var entry = _entries.GetOrAdd(key, _ => new Entry { FirstFailureUtc = now });

        lock (entry)
        {
            // An old streak, or a lock that has run out, starts a fresh count.
            if (now - entry.FirstFailureUtc > FailureWindow
                || (entry.LockedUntilUtc is { } lockedUntil && lockedUntil <= now))
            {
                entry.Failures = 0;
                entry.FirstFailureUtc = now;
                entry.LockedUntilUtc = null;
            }

            entry.Failures++;

            if (entry.Failures >= MaxFailures)
            {
                entry.LockedUntilUtc = now + LockDuration;
            }

            return entry.Failures;
        }
    }

    public void Reset(string email)
    {
        _entries.TryRemove(Normalize(email), out _);
    }

    private void Prune(DateTime now)
    {
        foreach (var pair in _entries)
        {
            bool expired;

            lock (pair.Value)
            {
                var lockEnded = pair.Value.LockedUntilUtc is null || pair.Value.LockedUntilUtc <= now;
                expired = lockEnded && now - pair.Value.FirstFailureUtc > FailureWindow;
            }

            if (expired)
            {
                _entries.TryRemove(pair.Key, out _);
            }
        }
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
