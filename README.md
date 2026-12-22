# أثر · Athar

An Arabic web platform that collects reports of missing children and reports of found children in one
place, sends every report to the competent authority (الجهة المختصة) for review before anything is
published, and suggests similar cases so that authority can reconnect a child with their family faster.

Graduation project. Full stack: ASP.NET Core Web API + Angular.

---

## Stack and versions

| Part | Choice | Why this version |
| --- | --- | --- |
| Backend | .NET 8 (LTS) | Long-term support, the version most Egyptian teams and hosts still run. Not the newest, not the oldest. |
| ORM | EF Core 8 + SQLite | No database server to install; the file is created on first run, so the project runs with zero setup. |
| Auth | JWT bearer tokens, PBKDF2 password hashing | Tokens carry the role, so the API and the UI can both enforce it. |
| Docs | Swagger / OpenAPI | Every endpoint is clickable at `/swagger`. |
| Frontend | Angular 21 (LTS) | Current mainstream line, one major behind the brand-new 22.x. Runs on Node 22. |
| Styling | Plain CSS on design tokens | No UI library; the Athar design system (v4) is implemented directly in `src/styles.scss`. |

Node: **22.12 or newer** (tested on 22.23). Node 20.19+ also works with Angular 21.

---

## Run it on Windows

You need the **.NET 8 SDK** and **Node.js 22**.

### 1. Backend (terminal 1)

```bat
cd backend\Athar.Api
dotnet restore
dotnet run
```

- API: <http://localhost:5225>
- Swagger: <http://localhost:5225/swagger>
- The database (`athar.db`) is created and migrated automatically on first run, and demo data is seeded.
- To start from a clean database, stop the app and delete `backend\Athar.Api\athar.db`.

### 2. Frontend (terminal 2)

```bat
cd frontend\athar-web
npm install
npm start
```

- Site: <http://localhost:4200>
- The dev server proxies `/api` and `/uploads` to the API, so there is no CORS setup to do.

### 3. Production build of the frontend

The API serves the site itself, so a production build goes into the API's `wwwroot`:

```bat
cd frontend\athar-web
npm run build
xcopy /E /Y /I dist\athar-web\browser ..\..\backend\Athar.Api\wwwroot
```

`npm run build` already uses `environment.production.ts`, where the API base is `/api` (same origin),
so there is nothing to edit for a normal deployment. After the copy, run the API and open
<http://localhost:5225>: the front end, the API and the photos all come from one process. The built
files are committed in `backend/Athar.Api/wwwroot`, so a host that only builds the .NET project still
gets the site.

---

## Deploy it (one site, one process)

The project is deployable as it stands: one ASP.NET Core app serves the Angular bundle, the API,
Swagger and the uploaded photos. The Angular output is already committed in
`backend/Athar.Api/wwwroot`, so a host only has to build the .NET project.

**Build command / project to publish:** `backend/Athar.Api/Athar.Api.csproj` (or `Athar.sln`).
Framework: .NET 8. Hosting model: in-process IIS. The SDK writes `web.config` during publish.

**Settings the host needs** (environment variables, not files):

| Name | Required | Value |
| --- | --- | --- |
| `Jwt__Key` | **Yes** | Signing key, at least 32 characters. Long random text. Without it the app refuses to start in Production. |
| `ASPNETCORE_ENVIRONMENT` | Recommended | `Production` |
| `Storage__DataDirectory` | No | Folder for `athar.db`. Default: the published site folder. |
| `Storage__UploadsPath` | No | Folder for the photos. Default: `wwwroot/uploads` in the published site. |
| `ConnectionStrings__DefaultConnection` | No | Default `Data Source=athar.db`, anchored to the data directory. |
| `Jwt__Issuer` / `Jwt__Audience` / `Jwt__ExpiryMinutes` | No | Already set in `appsettings.json`. |
| `Seed__AdminEmail` / `Seed__AdminPassword` | **Yes, on a new Production database** | Creates the first admin account when the database has no accounts. The password needs 12+ characters and is checked against a common-password list. Ignored once any account exists. |
| `Seed__AdminName` | No | Display name of that first admin. |
| `Seed__DemoData` | No | `true` loads the demo accounts and reports on a new database outside Development (for a demo site only). Default: off. |

On the first start the app applies the EF Core migration and creates the SQLite file. In Development it
also seeds the demo accounts and reports; anywhere else it seeds them only when `Seed__DemoData=true`,
and otherwise creates just the admin from `Seed__AdminEmail` / `Seed__AdminPassword`. A database that
already has accounts is never touched. The startup log prints the environment and the resolved
database, uploads and web root paths, so it is obvious where the data landed.

**What a first deploy can still trip over**

- **A missing `Jwt__Key`.** The app stops with a clear message instead of running with a public key.
- **A `Jwt__Key` under 32 characters.** HS256 rejects it; the app stops at startup too.
- **The site folder being rebuilt on every deploy.** `athar.db` and `wwwroot/uploads` live inside it by
default. Point `Storage__DataDirectory` and `Storage__UploadsPath` at a folder outside the deploy
target if the host wipes the site folder, otherwise a redeploy starts from an empty database.
- **Free tiers that idle the app.** The first request after a pause is slow while the process starts.
- **Google Fonts.** The page loads IBM Plex Sans Arabic from `fonts.googleapis.com`; offline or
blocked networks fall back to the system Arabic font.
- **HTTPS.** No `UseHttpsRedirection` and no forwarded-header setup: the host terminates TLS and serves
plain HTTP to the app, which is what IIS in-process hosting expects.

---

## Demo accounts

All accounts use the domain `@athar.local`. They exist only in Development, or on a host that sets
`Seed__DemoData=true`; their passwords are public, so never leave them on a site with real reports.

| Role | Email | Password | What they can do |
| --- | --- | --- | --- |
| الجهة المختصة (Authority) | `authority@athar.local` | `Authority@123` | Review the queue, approve, reject with a reason, close a case, see ranked match candidates, see reporter contact details |
| مدير (Admin) | `admin@athar.local` | `Admin@123` | Everything the authority can do |
| مبلّغ (Reporter) | `reporter@athar.local` | `Reporter@123` | Sign in; cannot reach the review queue (403) |

Anyone can submit a report without an account from the «أبلغ الآن» page.

The login page has a button that fills the authority credentials for you, so a demo needs no typing.

### Seeded data

13 reports: 6 approved missing-child cases, 5 found-child reports (never public), and 2 pending
reports that already match each other — a missing 3-year-old and a found child, both in حلوان — so
the matching screen has something to show on the first click.

---

## The flow to demo

1. Open <http://localhost:4200/report>, choose «طفل مفقود», fill the form, send it. You get a report
   number like `ATH-26-1014` and the report is **pending**.
2. Sign in as the authority. Go to «بلاغات الجهة المختصة».
3. Open the new report. The right-hand panel shows the ranked candidates with a score out of 100 and
   the reason for each part of the score.
4. Press «اعتماد البلاغ». The report becomes **approved** and appears in the public list at
   `/missing`; before approval it returns 404 there.
5. Press «تم العثور · إغلاق الحالة» when the child is back with their family.

---

## API

Base URL `http://localhost:5225`. All responses are JSON. Enums travel as strings
(`"Missing"`, `"Pending"`).

### Public (no token)

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a reporter account |
| `POST` | `/api/auth/login` | Get a JWT |
| `POST` | `/api/reports` | Submit a report (multipart form, up to three `Photos`) |
| `POST` | `/api/reports/track` | Body `{ "reportNumber", "phone" }` — the reporter's own status. Rate limited |
| `GET` | `/api/reports/public` | Approved **missing-child** reports only. Paged + search |
| `GET` | `/api/reports/public/{id}` | One approved missing-child report |

`GET /api/reports/public` accepts `search`, `governorate`, `gender`, `ageFrom`, `ageTo`, `page`,
`pageSize` (max 50).

### Authority / admin only (Bearer token)

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/reports` | Full queue. `search`, `status`, `type`, `page`, `pageSize` |
| `GET` | `/api/reports/{id}` | One report, including reporter contact details |
| `GET` | `/api/reports/stats` | Counts per status |
| `GET` | `/api/reports/{id}/matches` | Ranked match candidates with score and reasons |
| `GET` | `/api/reports/{id}/events` | The report's history: what happened, who did it, when, and the note |
| `POST` | `/api/reports/{id}/approve` | Body `{ "note": "..." }` — only on a `Pending` report |
| `POST` | `/api/reports/{id}/reject` | Body `{ "note": "..." }` — the note is required, and only on a `Pending` report |
| `POST` | `/api/reports/{id}/resolve` | Body `{ "note": "..." }` — closes an approved case |
| `POST` | `/api/reports/{id}/reopen` | Body `{ "note": "..." }` — the note is required; returns a decided report to `Pending` |
| `POST` | `/api/reports/{id}/match` | Body `{ "candidateId": 12, "note": "..." }` — confirms a suggested case as the same child |
| `GET` | `/api/auth/me` | The signed-in user |

Photos are stored on disk under `backend/Athar.Api/wwwroot/uploads` and served from `/uploads/<file>`.
Limits: up to 3 photos per report, 5 MB each, JPG/PNG/WebP only. The report form shrinks photos in
the browser before uploading, so a normal phone picture goes through without the reporter resizing it.

`POST /api/reports/track` answers with that one report's own fields and nothing else: the phone has
to be the one written on the report, and the endpoint allows 8 tries per address per 10 minutes.

A public case page (`/missing/{publicId}`) carries Open Graph tags with the child's name, age,
governorate and photo, so a link shared on WhatsApp or Facebook shows the case instead of the
generic site card.

### Report statuses

`Pending` (قيد المراجعة) → `Approved` (معتمد) → `Matched` (مطابقة محتملة) → `Resolved` (تم العثور).
`Rejected` (مرفوض) is the other outcome of review and always carries a reason.

Approve and reject are the decision on a report that is still `Pending`, and nothing else: a report
that already has a decision cannot be flipped by pressing them again, so a published case cannot be
taken off the site by a stray click. Changing a decision is its own action, `reopen`, which needs a
reason and puts the report back in the queue as `Pending`.

Every decision writes a line to `ReportEvents` — created, approved, rejected, resolved, reopened,
matched — with the actor's name and the note that came with it, and the case page shows it as a
timeline. A match writes a line on both reports, each naming the other one.

`Matched` (مطابقة مؤكدة) is set only by `match`: the authority picks one of the suggested cases and
confirms it, and both reports move to `Matched` with `MatchedReportId` pointing at each other, so the
link opens from either case page. A report that is already matched is no longer suggested as a
candidate for another case.

---

## How matching works

`Services/MatchingService.cs` compares a report with the reports of the opposite type and scores each
pair out of 100:

| Signal | Weight |
| --- | --- |
| Age proximity (exact age, or derived from birth year) | 25 |
| Gender | 10 (5 when one side is unknown) |
| Governorate | 18 |
| Area | 12 |
| Date proximity (same day down to 30 days) | 20 |
| Description and clothing similarity (word overlap, Arabic letter variants folded) | 15 |

The result is a ranked list with a per-signal breakdown. It only suggests candidates; the authority
decides. It never claims to identify a child.

---

## Project structure

```
athar/
├─ Athar.sln
├─ README.md
├─ .gitignore
├─ backend/
│  └─ Athar.Api/
│     ├─ Controllers/      AuthController, ReportsController
│     ├─ Models/           Report, User, enums, JwtOptions
│     ├─ DTOs/             request/response shapes, PagedResult, queries
│     ├─ Data/             AppDbContext, DbSeeder
│     ├─ Services/         AuthService, TokenService, ReportService,
│     │                    MatchingService, FileStorageService, ReportMapper
│     ├─ Middleware/       ErrorHandlingMiddleware
│     ├─ Common/           AppException, ApiError, CorsPolicies, StoragePaths
│     ├─ Migrations/       EF Core migration (InitialCreate)
│     ├─ wwwroot/          the built Angular site (committed) + uploads/
│     ├─ Program.cs
│     └─ appsettings.json
└─ frontend/
   └─ athar-web/
      ├─ proxy.conf.json        /api and /uploads → localhost:5225
      └─ src/
         ├─ styles.scss         the whole design system as tokens + .at-* classes
         ├─ environments/
         └─ app/
            ├─ core/            models, services, JWT interceptor, route guards
            ├─ features/
            │  ├─ home/         photo hero, how it works, latest cases, closing CTA
            │  ├─ about/        the idea, the problem, the solution
            │  ├─ how/          كيف يعمل أثر؟
            │  ├─ missing/      public list: search, filters, paging
            │  ├─ child/        one approved case
            │  ├─ report/       the report form + success state
            │  ├─ contact/      contact page (sending is not active yet)
            │  ├─ auth/         sign in
            │  └─ authority/    review queue + case review with matches
            ├─ app.ts           header, nav, footer
            └─ app.routes.ts    lazy-loaded routes
```

---

## Frontend notes

- Arabic and RTL throughout (`<html lang="ar" dir="rtl">`). The home page has an English version,
  toggled from the hero.
- Font: IBM Plex Sans Arabic from Google Fonts, with a system fallback.
- Colours, type scale, radii, badges and button variants follow the Athar design system v4.
- The JWT is kept in `localStorage` and attached by a functional `HttpInterceptorFn`; a 401 signs the
  user out and sends them to the sign-in page.
- Light and dark mode: the button at the end of the header nav switches the theme, the choice is kept
  in `localStorage`, and `index.html` applies it before the first paint so a reload never flashes the
  wrong theme. Dark mode is a second set of values for the same tokens in `styles.scss`, so every
  `.at-` class follows without a second stylesheet.
- `authGuard`, `authorityGuard` and `guestGuard` protect the routes.
- The 122 emergency number is a `tel:` link everywhere it appears.

---

## Still thin / not built

Honest list, so nothing looks finished that is not:

- **No reporter dashboard.** After submitting, a person gets a report number but cannot follow its
  status on the site. «متابعة بلاغي» is not implemented; the success screen offers «تقديم بلاغ آخر»
  and the public list instead.
- **No account management for the authority.** Authority and admin accounts come from the seed; there
  is no screen to create another one, and public sign-up can only create reporters.
- **Contact form does not send.** It says so on the page. No email integration.
- **No email or SMS notifications** anywhere, by design: the copy rules forbid promising them.
- **`Matched` status is defined but no action sets it.** Approve and close are wired; marking a
  specific candidate as the match is not.
- **Photos are written to the site folder by default.** Fine for a demo; a real deployment needs
  object storage, or at least `Storage__UploadsPath` pointed at a persistent volume.
- **The JWT signing key is not in the repository.** A host must supply `Jwt__Key`; the Development
  fallback in `Models/JwtOptions.cs` only applies when `ASPNETCORE_ENVIRONMENT` is `Development`.
- **No unit tests.** The Angular test target was removed (its vitest/jsdom peer set breaks
  `npm install` on npm 10.9); nothing replaces it yet.

---

## Security notes

- Passwords are hashed with ASP.NET Core `PasswordHasher` (PBKDF2, per-user salt); the plain password
  is never stored.
- Public endpoints return only approved missing-child reports and never include the reporter's phone
  number. Found-child reports are not reachable from any public route.
- Review actions require the `Authority` or `Admin` role; the role is read from the token, not from
  the request body.
- Uploads are checked by size, extension and content type, and stored under a generated file name.
- The JWT signing key is read from configuration only. `appsettings.json` carries no key; a deployed
  site takes `Jwt__Key` from its environment, and the app will not start in Production without it.
- Password hashing uses 600,000 PBKDF2 rounds. Older hashes are upgraded on the owner's next sign-in.
- After 10 wrong passwords an account is locked for 15 minutes (counted per email, on top of the
  per-address login rate limit). A locked account is refused even with the right password, and an email
  that does not exist is counted too, so the lock does not reveal which emails are registered. The
  counters live in memory and reset when the app restarts.
- Passwords are checked against a common-password list and against the owner's email. Authority and
  admin accounts need 12+ characters; reporters need 8+.
- Tokens accept only HS256 and must carry an expiry. On every request the role in the token must match
  the role stored for the account, so a demoted or disabled account stops working at once.
- Every response carries the security headers, error answers included, and `/api` answers are sent
  with `Cache-Control: no-store` unless the action chose its own caching (photos do).
- Request bodies are capped at 1 MB, except the report form (20 MB, photos).
- Demo accounts are never created on a Production database unless `Seed__DemoData=true` is set.
- Dependabot (`.github/dependabot.yml`) opens weekly pull requests for NuGet and npm updates.
