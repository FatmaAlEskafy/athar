namespace Athar.Api.Models;

/// <summary>
/// Reporter: anyone who submits a report (public account).
/// Authority: the competent authority (الجهة المختصة) who reviews reports.
/// Admin: manages accounts and can do everything the authority can.
/// </summary>
public enum UserRole
{
    Reporter = 1,
    Authority = 2,
    Admin = 3
}
