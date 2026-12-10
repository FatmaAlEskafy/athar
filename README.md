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

```bat
cd frontend\athar-web
npm run build
```

Output goes to `frontend\athar-web\dist\athar-web`. If the API runs somewhere other than
`http://localhost:5225`, edit `src/environments/environment.production.ts` before building.

---

## Demo accounts

All accounts use the domain `@athar.local`.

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
| `POST` | `/api/reports` | Submit a report (multipart form, optional `Photo`) |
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
| `POST` | `/api/reports/{id}/approve` | Body `{ "note": "..." }` |
| `POST` | `/api/reports/{id}/reject` | Body `{ "note": "..." }` — the note is required |
| `POST` | `/api/reports/{id}/resolve` | Body `{ "note": "..." }` — closes the case |
| `GET` | `/api/auth/me` | The signed-in user |

Photos are stored on disk under `backend/Athar.Api/wwwroot/uploads` and served from `/uploads/<file>`.
Limits: 5 MB, JPG/PNG/WebP only.

### Report statuses

`Pending` (قيد المراجعة) → `Approved` (معتمد) → `Matched` (مطابقة محتملة) → `Resolved` (تم العثور).
`Rejected` (مرفوض) is the other outcome of review and always carries a reason.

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
│     ├─ Common/           AppException, ApiError, CorsPolicies
│     ├─ Migrations/       EF Core migration (InitialCreate)
│     ├─ wwwroot/uploads/  uploaded photos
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
- **Photos are stored on local disk.** Fine for a demo; a real deployment needs object storage.
- **No unit tests.** The Angular test target was removed (its vitest/jsdom peer set breaks
  `npm install` on npm 10.9); nothing replaces it yet.
- **`Matched` status is defined but no action sets it.** Approve and close are wired; marking a
  specific candidate as the match is not.
- The JWT signing key in `appsettings.json` is a development placeholder and must be replaced before
  any real deployment.

---

## Security notes

- Passwords are hashed with ASP.NET Core `PasswordHasher` (PBKDF2, per-user salt); the plain password
  is never stored.
- Public endpoints return only approved missing-child reports and never include the reporter's phone
  number. Found-child reports are not reachable from any public route.
- Review actions require the `Authority` or `Admin` role; the role is read from the token, not from
  the request body.
- Uploads are checked by size, extension and content type, and stored under a generated file name.
