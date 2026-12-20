using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Athar.Api.Common;
using Athar.Api.Data;
using Athar.Api.DTOs;
using Athar.Api.Middleware;
using Athar.Api.Models;
using Athar.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------------
// Runtime storage: the SQLite file and the uploaded photos.
// Both default to the folder the site is published to (the content root), so a
// host with a persistent disk keeps them across restarts and redeploys. Neither
// path is ever a temp folder unless the host overrides it that way.
// ---------------------------------------------------------------------------
var contentRoot = builder.Environment.ContentRootPath;
var webRoot = builder.Environment.WebRootPath ?? Path.Combine(contentRoot, "wwwroot");

var configuredDataDirectory = builder.Configuration["Storage:DataDirectory"];
var dataDirectory = Path.GetFullPath(string.IsNullOrWhiteSpace(configuredDataDirectory)
    ? contentRoot
    : configuredDataDirectory);
Directory.CreateDirectory(dataDirectory);

var configuredUploadsDirectory = builder.Configuration["Storage:UploadsPath"];
var uploadsDirectory = Path.GetFullPath(string.IsNullOrWhiteSpace(configuredUploadsDirectory)
    ? Path.Combine(webRoot, "uploads")
    : configuredUploadsDirectory);
Directory.CreateDirectory(uploadsDirectory);

// ---------------------------------------------------------------------------
// Database: SQLite, so the project runs with zero database setup. A relative
// file name in the connection string is anchored to the data directory above.
// ---------------------------------------------------------------------------
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
                       ?? "Data Source=athar.db";

var sqlite = new SqliteConnectionStringBuilder(connectionString);

if (!Path.IsPathRooted(sqlite.DataSource) && !sqlite.DataSource.Equals(":memory:", StringComparison.OrdinalIgnoreCase))
{
    sqlite.DataSource = Path.Combine(dataDirectory, sqlite.DataSource);
}

connectionString = sqlite.ToString();

var storagePaths = new StoragePaths(dataDirectory, uploadsDirectory, sqlite.DataSource);

builder.Services.AddSingleton(storagePaths);
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));

// ---------------------------------------------------------------------------
// Application services
// ---------------------------------------------------------------------------
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));

// 600,000 PBKDF2-HMAC-SHA256 rounds, the current OWASP figure (the library default is 100,000).
// Existing hashes keep working: AuthService.LoginAsync re-hashes a password at the new cost on the
// next successful sign-in, because the hasher reports SuccessRehashNeeded for the old ones.
builder.Services.Configure<PasswordHasherOptions>(options => options.IterationCount = 600_000);

builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddSingleton<ILoginAttemptTracker, LoginAttemptTracker>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();
builder.Services.AddScoped<IMatchingService, MatchingService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IAccountService, AccountService>();
builder.Services.AddSingleton<IPublicIdCodec, PublicIdCodec>();
builder.Services.AddSingleton<IPhotoUrlSigner, PhotoUrlSigner>();

// ---------------------------------------------------------------------------
// JWT authentication
// The signing key is not in the repository. On a host it must arrive as the
// Jwt__Key environment variable; the Development fallback below only applies
// when ASPNETCORE_ENVIRONMENT is Development.
// ---------------------------------------------------------------------------
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));

var jwtKey = builder.Configuration["Jwt:Key"];

if (string.IsNullOrWhiteSpace(jwtKey))
{
    if (!builder.Environment.IsDevelopment())
    {
        throw new InvalidOperationException(
            "Jwt:Key is not configured. Set the Jwt__Key environment variable on the host " +
            $"(at least {JwtOptions.MinimumKeyBytes} characters). The app refuses to start in the " +
            $"'{builder.Environment.EnvironmentName}' environment without it.");
    }

    jwtKey = JwtOptions.DevelopmentFallbackKey;
}

if (Encoding.UTF8.GetByteCount(jwtKey) < JwtOptions.MinimumKeyBytes)
{
    throw new InvalidOperationException(
        $"Jwt:Key must be at least {JwtOptions.MinimumKeyBytes} bytes for HS256 signing.");
}

builder.Services.PostConfigure<JwtOptions>(options => options.Key = jwtKey);

var jwtOptions = new JwtOptions
{
    Key = jwtKey,
    Issuer = builder.Configuration["Jwt:Issuer"] ?? "Athar.Api",
    Audience = builder.Configuration["Jwt:Audience"] ?? "Athar.Web"
};

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),

            // Only the algorithm TokenService signs with is accepted, and a token must carry an
            // expiry, so an unsigned or differently signed token never gets as far as the claims.
            ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 },
            RequireSignedTokens = true,
            RequireExpirationTime = true
        };
    });

builder.Services.AddAuthorization();

// ---------------------------------------------------------------------------
// CORS for the Angular dev server only.
// The published site serves the front end from the API itself, so production
// requests are same-origin and carry no Origin header: this policy never
// engages there and nothing in production depends on it.
// ---------------------------------------------------------------------------
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                     ?? new[] { "http://localhost:4200" };

builder.Services.AddCors(options =>
    options.AddPolicy(CorsPolicies.AngularDev, policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()));

// ---------------------------------------------------------------------------
// Controllers: enums travel as readable strings ("Missing", "Pending").
// ---------------------------------------------------------------------------
// Every request body is capped at 1 MB unless an action says otherwise. The only action that takes
// big bodies is the report form (photos), which sets its own 20 MB limit with the RequestSizeLimit
// attribute; the action-level limit runs after this global one and wins.
builder.Services.AddControllers(options =>
        options.Filters.Add(new RequestSizeLimitAttribute(1024 * 1024)))
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// Do not announce the web server's name and version on every response.
builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);

// One predictable body for validation failures.
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(entry => entry.Value is { Errors.Count: > 0 })
            .ToDictionary(
                entry => entry.Key,
                entry => entry.Value!.Errors
                    .Select(error => string.IsNullOrWhiteSpace(error.ErrorMessage) ? "قيمة غير صحيحة." : error.ErrorMessage)
                    .ToArray());

        return new BadRequestObjectResult(new ValidationProblemDetails(errors)
        {
            Title = "تحقق من البيانات المدخلة.",
            Status = StatusCodes.Status400BadRequest
        });
    };
});

// ---------------------------------------------------------------------------
// Rate limits
// The public status lookup takes a report number and a phone, so without a limit it is an
// oracle for grinding phone numbers. Eight tries per address per ten minutes is plenty for a
// person who mistyped their number once.
// ---------------------------------------------------------------------------
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy(RateLimitPolicies.TrackLookup, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 8,
                Window = TimeSpan.FromMinutes(10),
                QueueLimit = 0
            }));

    // Ten password tries per address per five minutes: a person who mistyped twice still gets
    // in, a script guessing passwords does not get anywhere.
    options.AddPolicy(RateLimitPolicies.Login, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(5),
                QueueLimit = 0
            }));

    // Three new accounts per address per hour.
    options.AddPolicy(RateLimitPolicies.Register, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 3,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));

    // Five reports per address per hour. A family submits one; a script cannot fill the disk.
    options.AddPolicy(RateLimitPolicies.ReportSubmit, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));

    // Six leads per address per hour. Enough for a family writing about one or two cases,
    // not enough to flood a case with noise.
    options.AddPolicy(RateLimitPolicies.LeadSubmit, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 6,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0
            }));

    options.OnRejected = async (context, ct) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(new ApiError
        {
            Status = StatusCodes.Status429TooManyRequests,
            Message = "محاولات كثيرة في وقت قصير. حاول بعد شوية.",
            TraceId = context.HttpContext.TraceIdentifier
        }, ct);
    };
});

// ---------------------------------------------------------------------------
// Swagger
// ---------------------------------------------------------------------------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Athar API",
        Version = "v1",
        Description = "Backend for Athar: reports of missing and found children, reviewed by the competent authority."
    });

    var scheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Paste the token from /api/auth/login. The 'Bearer ' prefix is added for you.",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference { Id = "Bearer", Type = ReferenceType.SecurityScheme }
    };

    options.AddSecurityDefinition("Bearer", scheme);
    options.AddSecurityRequirement(new OpenApiSecurityRequirement { [scheme] = Array.Empty<string>() });
});

var app = builder.Build();

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------
// The site runs behind the host's reverse proxy, so the scheme and client address arrive in
// headers. Link previews and the rate limit both need them.
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseMiddleware<ErrorHandlingMiddleware>();

// Swagger describes every endpoint and every field, which is a map for anyone probing the site.
// It stays on in Development only; the published site answers /swagger with the usual 404.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Athar API v1");
        options.RoutePrefix = "swagger";
    });
}

// The Angular build lives in wwwroot; uploaded photos live in the storage folder
// (wwwroot/uploads by default, or Storage:UploadsPath) and are served at /api/photos/{name}.
// The uploads folder lives inside wwwroot on the default configuration, so the static file
// middleware would serve every stored photo at /uploads/<name> with no check at all. Close that
// path before static files run; photos are served only by /api/photos/{name}.
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/uploads", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }

    await next();
});

app.UseStaticFiles();

// Uploaded photos are deliberately NOT a static folder. They are served by /api/photos/{name},
// which answers only for a published case or for a link the API signed for the authority, so a
// photo of a pending report or of a found child never has a public address.

app.UseCors(CorsPolicies.AngularDev);
app.UseRateLimiter();
app.UseAuthentication();
app.UseMiddleware<ActiveUserMiddleware>();
app.UseAuthorization();

app.MapControllers();

// Everything the API and Swagger do not claim is handed to the Angular app, so
// deep links such as /missing/7 reload correctly instead of returning 404.
// Unknown /api paths still answer with JSON, never with index.html.
app.MapFallback(async context =>
{
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        await context.Response.WriteAsJsonAsync(new ApiError
        {
            Status = StatusCodes.Status404NotFound,
            Message = "المسار غير موجود.",
            TraceId = context.TraceIdentifier
        });

        return;
    }

    var indexFile = Path.Combine(webRoot, "index.html");

    if (!File.Exists(indexFile))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        context.Response.ContentType = "text/plain; charset=utf-8";
        await context.Response.WriteAsync(
            "index.html is missing. Build the Angular app and copy its output into backend/Athar.Api/wwwroot.");

        return;
    }

    var html = await File.ReadAllTextAsync(indexFile);

    // A public case page gets its own link preview: WhatsApp and the other previews read the
    // meta tags of the HTML they fetch, and they never run the Angular app.
    var segments = context.Request.Path.Value?.Trim('/').Split('/', StringSplitOptions.RemoveEmptyEntries)
                   ?? Array.Empty<string>();

    if (segments.Length == 2 && segments[0].Equals("missing", StringComparison.OrdinalIgnoreCase))
    {
        var preview = await SharePreview.TryBuildAsync(
            context.Request,
            segments[1],
            context.RequestServices.GetRequiredService<AppDbContext>(),
            context.RequestServices.GetRequiredService<IPublicIdCodec>());

        if (preview is not null)
        {
            html = SharePreview.Inject(html, preview);
        }
    }

    context.Response.ContentType = "text/html; charset=utf-8";
    context.Response.Headers.CacheControl = "no-cache";
    await context.Response.WriteAsync(html, Encoding.UTF8);
});

app.Logger.LogInformation("Environment: {Environment}", app.Environment.EnvironmentName);
app.Logger.LogInformation("Database file: {DatabaseFile}", storagePaths.DatabaseFile);
app.Logger.LogInformation("Uploads folder: {UploadsDirectory}", storagePaths.UploadsDirectory);
app.Logger.LogInformation("Web root: {WebRoot}", webRoot);

// Create the database, apply migrations and load the demo data.
await DbSeeder.MigrateAndSeedAsync(app.Services);

app.Run();
