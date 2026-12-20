using Athar.Api.Common;
using Athar.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Data;

/// <summary>
/// Creates the database and loads demo data so the whole flow is clickable straight after
/// <c>dotnet run</c>: demo accounts, approved missing-child cases, found-child reports and
/// a couple of pending reports waiting for review.
/// The demo accounts have passwords that are printed in the README, so they are created only in
/// Development or when the host sets <c>Seed__DemoData=true</c>. Any other fresh database gets no
/// demo accounts; the first admin comes from <c>Seed__AdminEmail</c> and <c>Seed__AdminPassword</c>.
/// </summary>
public static class DbSeeder
{
    public static async Task MigrateAndSeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();

        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DbSeeder");

        await db.Database.MigrateAsync();

        if (await db.Users.AnyAsync())
        {
            logger.LogInformation("Database already contains data, skipping the demo seed.");
            return;
        }

        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var environment = scope.ServiceProvider.GetRequiredService<IHostEnvironment>();

        var seedDemoData = environment.IsDevelopment() || configuration.GetValue<bool>("Seed:DemoData");

        if (!seedDemoData)
        {
            await SeedFirstAdminAsync(db, hasher, configuration, logger);
            return;
        }

        if (!environment.IsDevelopment())
        {
            logger.LogWarning(
                "Seed__DemoData is on in the {Environment} environment: demo accounts with publicly known " +
                "passwords were just created. Change their passwords or switch the setting off before real use.",
                environment.EnvironmentName);
        }

        var admin = NewUser("مدير المنصة", "admin@athar.local", "Admin@123", UserRole.Admin, "+201000000001", hasher);
        var authority = NewUser("الجهة المختصة", "authority@athar.local", "Authority@123", UserRole.Authority, "+201000000002", hasher);
        var reporter = NewUser("منى حسن", "reporter@athar.local", "Reporter@123", UserRole.Reporter, "+201000000003", hasher);

        db.Users.AddRange(admin, authority, reporter);
        await db.SaveChangesAsync();

        var today = DateTime.UtcNow.Date;
        var reports = new List<Report>();
        var sequence = 1000;

        void Add(
            ReportType type,
            string childName,
            int? age,
            Gender gender,
            string governorate,
            string area,
            int daysAgo,
            string description,
            string clothing,
            ReportStatus status,
            string reporterName,
            string reporterPhone,
            string relation)
        {
            sequence++;

            reports.Add(new Report
            {
                ReportNumber = $"ATH-26-{sequence}",
                Type = type,
                ChildName = childName,
                Age = age,
                Gender = gender,
                Governorate = governorate,
                Area = area,
                IncidentDate = today.AddDays(-daysAgo),
                IncidentTime = "17:30",
                Description = description,
                Clothing = clothing,
                ReporterName = reporterName,
                ReporterPhone = reporterPhone,
                ReporterRelation = relation,
                Status = status,
                CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
                ReviewedAt = status == ReportStatus.Pending ? null : DateTime.UtcNow.AddDays(-daysAgo).AddHours(6),
                ReviewedByUserId = status == ReportStatus.Pending ? null : authority.Id
            });
        }

        // ---- Approved missing-child cases (visible on the public list) ----
        Add(ReportType.Missing, "يوسف أحمد محمود", 7, Gender.Male, "الغربية", "المحلة الكبرى", 5,
            "خرج من أمام المدرسة ولم يعد. كان يرتدي زي المدرسة.",
            "قميص أزرق وبنطلون كحلي وحقيبة سوداء", ReportStatus.Approved, "أحمد محمود", "+201001112201", "الأب");

        Add(ReportType.Missing, "مريم سيد عبد الله", 5, Gender.Female, "القاهرة", "مدينة نصر", 12,
            "اختفت أثناء اللعب أمام المنزل في الشارع الجانبي.",
            "فستان وردي وحذاء أبيض", ReportStatus.Approved, "سيد عبد الله", "+201001112202", "الأب");

        Add(ReportType.Missing, "عمر خالد إبراهيم", 9, Gender.Male, "الإسكندرية", "سموحة", 3,
            "لم يعد من عند صديقه في نفس الشارع.",
            "تي شيرت أحمر وبنطلون جينز", ReportStatus.Approved, "خالد إبراهيم", "+201001112203", "الأب");

        Add(ReportType.Missing, "سلمى محمد فتحي", 4, Gender.Female, "الدقهلية", "المنصورة", 20,
            "فُقدت في سوق المدينة وقت الزحام.",
            "جاكيت بيج وبنطلون أسود", ReportStatus.Approved, "محمد فتحي", "+201001112204", "الأب");

        Add(ReportType.Missing, "آدم حسن علي", 6, Gender.Male, "الغربية", "طنطا", 8,
            "خرج للشارع ولم يرجع.",
            "بلوفر رمادي وبنطلون بني", ReportStatus.Approved, "حسن علي", "+201001112205", "الأب");

        Add(ReportType.Missing, "نور الدين مصطفى", 11, Gender.Male, "الجيزة", "فيصل", 15,
            "غادر المنزل بعد خلاف بسيط ولم يعد حتى الآن.",
            "قميص أبيض وبنطلون أسود", ReportStatus.Approved, "مصطفى كامل", "+201001112206", "الأب");

        // ---- Found-child reports: never public, only the authority sees them ----
        Add(ReportType.Found, "طفل غير معروف", 7, Gender.Male, "الغربية", "المحلة الكبرى", 4,
            "عُثر على طفل يبكي بجوار محطة القطار ولا يعرف عنوانه.",
            "قميص أزرق وبنطلون كحلي", ReportStatus.Approved, "محمود سعيد", "+201001112301", "مواطن");

        Add(ReportType.Found, "طفلة غير معروفة", 5, Gender.Female, "القاهرة", "مدينة نصر", 11,
            "عُثر على طفلة أمام أحد المحلات، تتحدث عن أمها.",
            "فستان وردي وحذاء أبيض", ReportStatus.Approved, "هالة كمال", "+201001112302", "مواطن");

        Add(ReportType.Found, "طفل غير معروف", 9, Gender.Male, "الإسكندرية", "سموحة", 2,
            "عُثر عليه في حديقة عامة، كان يبحث عن أسرته.",
            "تي شيرت أحمر وبنطلون جينز", ReportStatus.Approved, "أيمن رشدي", "+201001112303", "مواطن");

        Add(ReportType.Found, "طفل غير معروف", 6, Gender.Male, "الغربية", "طنطا", 7,
            "عُثر عليه في المسجد ولا يعرف اسم الشارع.",
            "بلوفر رمادي وبنطلون بني", ReportStatus.Approved, "سامي عبد الرحمن", "+201001112304", "مواطن");

        Add(ReportType.Found, "طفل غير معروف", 10, Gender.Male, "الشرقية", "الزقازيق", 30,
            "عُثر على طفل في سوق الزقازيق.",
            "قميص أزرق", ReportStatus.Approved, "نادية فؤاد", "+201001112305", "مواطن");

        // ---- Pending reports: waiting for the authority ----
        Add(ReportType.Missing, "رنا إبراهيم سعد", 3, Gender.Female, "القاهرة", "حلوان", 1,
            "فُقدت أثناء التسوق مع والدتها.",
            "فستان أصفر وحذاء بنفسجي", ReportStatus.Pending, "إبراهيم سعد", "+201001112401", "الأب");

        Add(ReportType.Found, "طفلة غير معروفة", 3, Gender.Female, "القاهرة", "حلوان", 0,
            "عُثر على طفلة تبكي أمام المخبز.",
            "فستان أصفر وحذاء بنفسجي", ReportStatus.Pending, "كريم منير", "+201001112402", "مواطن");

        db.Reports.AddRange(reports);
        await db.SaveChangesAsync();

        logger.LogInformation("Seeded {Users} users and {Reports} reports.", 3, reports.Count);
    }

    /// <summary>
    /// A fresh database with no demo data: create the first admin from configuration, so there is a
    /// way to sign in and make the authority accounts without any password living in the source.
    /// </summary>
    private static async Task SeedFirstAdminAsync(
        AppDbContext db,
        IPasswordHasher<User> hasher,
        IConfiguration configuration,
        ILogger logger)
    {
        var email = configuration["Seed:AdminEmail"]?.Trim().ToLowerInvariant();
        var password = configuration["Seed:AdminPassword"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            logger.LogWarning(
                "The database has no accounts and no demo data was requested, so nobody can sign in as staff. " +
                "Set Seed__AdminEmail and Seed__AdminPassword to create the first admin, " +
                "or Seed__DemoData=true for a demo.");
            return;
        }

        try
        {
            PasswordPolicy.Validate(password, email, staff: true);
        }
        catch (AppException exception)
        {
            throw new InvalidOperationException(
                $"Seed__AdminPassword is too weak for an admin account: {exception.Message}");
        }

        var name = configuration["Seed:AdminName"];

        var admin = new User
        {
            FullName = string.IsNullOrWhiteSpace(name) ? "مدير المنصة" : name.Trim(),
            Email = email,
            Role = UserRole.Admin,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        admin.PasswordHash = hasher.HashPassword(admin, password);

        db.Users.Add(admin);
        await db.SaveChangesAsync();

        logger.LogInformation("Created the first admin account from configuration.");
    }

    private static User NewUser(
        string fullName,
        string email,
        string password,
        UserRole role,
        string phone,
        IPasswordHasher<User> hasher)
    {
        var user = new User
        {
            FullName = fullName,
            Email = email,
            Role = role,
            PhoneNumber = phone,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        user.PasswordHash = hasher.HashPassword(user, password);

        return user;
    }
}
