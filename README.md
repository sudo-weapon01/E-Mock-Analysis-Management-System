# E-Mock Analysis & Report Card Management System

**Better Analysis… Brighter Future!**

A production-quality, **multi-school** web application for SBA (School-Based Assessment),
Mock Exam and Report Card analysis for Ghanaian Basic/JHS schools (adaptable to SHS).

> One deployment serves many schools. Each school's data is completely isolated by
> database Row Level Security (RLS). The software owner manages all schools through a
> **Super Admin** area. **Lifetime licence — no renewal, no expiry, no activation server.**

**Tech stack:** Next.js 15 (App Router, TypeScript strict) · Tailwind CSS + shadcn/ui ·
Supabase (Postgres + Auth + Storage, `@supabase/ssr`) · Recharts · @react-pdf/renderer ·
React Hook Form + Zod · TanStack Table · SheetJS · Dexie · Serwist PWA · Vitest

---

## 1. Features (build status)

| Phase | Module | Status |
| ----- | ------ | ------ |
| 1 | Project setup, schema + RLS helpers, Supabase Auth (roles/school/suspended redirects), password rules, login rate limiting, forced first-login password change, security headers, seed, app layout with sidebar | ✅ |
| 5 | **Computation engine** — weighted totals, paper components, grading scales, aggregates, raw-score totals, competition ranking (1224), descriptive statistics, grade distribution | ✅ |
| 5 | **Score entry grid** (`/results`) — live totals/grades/positions while typing, debounced auto-save, absent toggle, approved sheets locked | ✅ |
| 7 | **Broadsheet** (`/broadsheet`) — students × subjects with grades, aggregate, position, summary rows, CSV export, A4 landscape print | ✅ |
| 7 | **Rankings** (`/rankings`) — aggregate, raw-score, per-subject and per-class rankings with proper tie handling | ✅ |
| 8 | **Report cards** (`/report-cards`) — on-screen cards *and* real PDFs generated server-side with `@react-pdf/renderer` (`/report-cards/pdf`, one card or a whole class), featuring photo, subject table, aggregate, position, both remarks, signature, stamp and a verification QR. Codes are issued/revoked from the card footer; `/verify/<CODE>` checks the frozen snapshot | ✅ |
| 9 | **Dashboard** — KPI cards, subject bar chart, grade donut, performance trend, attainment bands, top performers | ✅ |
| 10 | **Results & grades analysis** (`/analysis`) — per-subject mean/median/SD/high/low, pass rates, gender comparison, grade × subject matrix, at-risk list | ✅ |
| 11 | **Subject teacher performance** (`/performance`) — teacher scorecards, strongest/weakest/most-improved, gender-gap analysis, subject × assessment matrix | ✅ |
| 12 | **Predictive & tracking analytics** (`/analytics`) — cohort trend, most improved, at-risk watchlist, linear-regression projections with confidence, per-student drill-down | ✅ |
| 14 | **Visual system** — colour palette, 3D tilt cards, scroll reveals, count-ups, animated SVG charts, loading skeletons, print styles. Public preview at `/showcase` | ✅ |
| 2 | **Super Admin** area — overview KPIs, `/super-admin/schools` (create a school with its first admin, suspend/activate with a reason), `/super-admin/announcements` (broadcast or target schools, shown as dashboard banners), `/super-admin/audit-log` (filterable, paginated trail of every consequential action) | ✅ |
| 3 | **Settings** (`/settings`) — school profile + branding uploads (logo, head teacher signature, stamp), academic years & terms, classes, subjects, teacher accounts, grading scale and the remark bank are all live. Setup checklist at `/setup` | ✅ |
| 4 | **Students** (`/students`) — search/filter/paginate, add/edit/delete with passport photo upload to Storage, Excel import (with template download) and Excel export | ✅ |
| 6 | **Score approval workflow** — teacher submits a sheet, admin approves or returns it with a comment, approved sheets lock the grid; `/approvals` admin queue with per-sheet entered-vs-expected counts, and every transition is audited | ✅ |
| 13 | **Offline-first shell + drafts** (localStorage score queue, auto-sync when back online), app-shell service worker (`public/sw.js`: visited pages readable offline, `/offline` fallback with the queued-marks summary), installable PWA (`/manifest.webmanifest`). Excel import/export live on `/students`. Native Windows build not offered — the PWA installs like an app | ✅ |

### Data source: live rows or labelled demo data

Every analysis screen reads `lib/data/results.ts`, which loads the signed-in
school's real Supabase rows. If that school has **no students or no scores yet**
it falls back to `lib/demo/dataset.ts` — a deterministic dataset (5 classes,
~150 students, 9 subjects, 3 assessments) so the modules are explorable
immediately. Demo pages are badged **"Demo data"** and never write to the
database. `lib/data/results-demo.ts` serves the same data to the public
`/showcase` page, which needs no login.

### Computation guarantees

`lib/computation/engine.ts` is pure and unit-tested (`tests/unit/computation.test.ts`):

- **Total** = class score × weight% + exam score × weight% (school-configurable, default 30/70).
- **Grade** from the school's `grading_scales`, falling back to the Ghana 1–9 default.
- **Aggregate** = sum of core grades + best *N* electives (lower is better).
- **Positions** use competition ranking, so ties share a place and the next value skips.
- Server actions recompute every derived column from raw marks, so a tampered
  client cannot persist an inflated grade.

### Design system quick reference

| Token | Where |
| ----- | ----- |
| Gradients (`--grad-brand/gold/mint/sunset/aurora/night`) | `app/globals.css`, used by `PageHeader` |
| Grade palette `--grade-1…9` | `app/globals.css`, `components/charts/palette.ts` |
| Animations (`em-fade-up`, `em-grow-bar`, `em-draw`, `em-pop`, `em-float`, `em-shimmer`, …) | `app/globals.css` — all disabled under `prefers-reduced-motion` |
| 3D cards | `components/motion/tilt-card.tsx` |
| Scroll reveal / count-up | `components/motion/reveal.tsx`, `components/motion/count-up.tsx` |
| Charts (no chart library) | `components/charts/*` — hand-built animated SVG |
| Loading states | `components/ui/loading.tsx` + per-route `loading.tsx` |

---

## 2. Prerequisites

- **Node.js 20+** (tested on 22) and npm
- A **Supabase** project (cloud) _or_ Docker for local Supabase
- A **Vercel** account (for deployment)

## 3. Supabase setup

### Option A — Local development (Docker required)

```bash
npx supabase start            # boots Postgres/Auth/Storage/Studio (see supabase/config.toml)
npx supabase db reset         # applies supabase/migrations/* then supabase/seed.sql
```

Local keys are printed by `npx supabase status -o env` — copy them into `.env.local`.

### Option B — Cloud project

1. Create a project at https://supabase.com (choose a region near your users).
2. Apply migrations and seed:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # runs supabase/migrations/*.sql in order
# then run supabase/seed.sql from the SQL editor (or):
npx supabase db execute -f supabase/seed.sql
```

3. In **Authentication → Providers → Email**, keep email/password enabled.
4. In **Storage**, the migration already creates the private buckets
   `student-photos` and `school-assets` with per-school RLS policies.

### Database schema

All schema lives in `supabase/migrations/`:

- `20261209000001_initial_schema.sql` — 19 tables, `current_school_id()` /
  `is_super_admin()` / `current_school_is_active()` SECURITY DEFINER helpers,
  complete RLS policies (school tenancy + Super Admin read-everywhere),
  the `handle_new_user()` sign-up trigger, private Storage buckets with
  school-prefixed paths (`school-assets/{school_id}/…`, `student-photos/{school_id}/…`)
  and the public `verify_report_code()` RPC.

**Key isolation guarantees (tested in `tests/integration/rls.test.ts`):**

- every school-owned row carries a non-null `school_id`;
- school users can only read/write `school_id = current_school_id()`;
- writes are blocked for members of **suspended** schools;
- `profiles.role` / `school_id` / `is_active` are **column-revoked** from the browser
  (no self-escalation to Super Admin, no re-activating a disabled account);
- Storage objects are only visible/writable under your own school prefix.

## 4. Local development

```bash
cp .env.example .env.local     # fill in Supabase values
npm install
npm run seed                   # creates demo users + uploads placeholder photos
npm run dev                    # http://localhost:3000
```

Run migrations + seed from scratch at any time:

```bash
npx supabase db reset && npm run seed
```

### Environment variables (`.env.example`)

| Variable                                               | Purpose                                             |
| ------------------------------------------------------ | --------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                             | Supabase project URL                                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                        | Public anon key (browser + RLS)                     |
| `SUPABASE_SERVICE_ROLE_KEY`                            | **Server-only** — account creation, seed, admin ops |
| `NEXT_PUBLIC_APP_URL`                                  | Absolute URL used in QR verification links          |
| `TEST_SUPABASE_URL` / `TEST_SUPABASE_SERVICE_ROLE_KEY` | Optional: enable RLS integration tests              |

## 5. Seed data & demo logins

`supabase/seed.sql` (database) + `scripts/seed.ts` (auth users + Storage) create:

- **2 demo schools** — _Glory JHS_ (setup complete) and _Hope Academy JHS_ (setup in progress)
  — proving data isolation;
- 3 JHS 3 streams, 9 subjects (4 core + 5 electives), **120 students per school** with
  placeholder photos, 3 Mock assessments (Mock 2 uses Paper 1 (40) / Paper 2 (60) components),
  score sheets in a mix of statuses (approved, submitted, one returned, one overdue DRAFT),
  grading scales, remark templates, verification codes and a sample announcement.

**Demo credentials** (change before any real use):

| Role                        | Email                                                        | Password         |
| --------------------------- | ------------------------------------------------------------ | ---------------- |
| Super Admin                 | `superadmin@emock.app`                                       | `SuperAdmin123!` |
| School admin (Glory JHS)    | `admin@gloryjhs.edu.gh`                                      | `Teacher123!`    |
| School admin (Hope Academy) | `admin@hopejhs.edu.gh`                                       | `Teacher123!`    |
| Teachers                    | `<name>@<school>.edu.gh` (e.g. `yaw.mensah@gloryjhs.edu.gh`) | `Teacher123!`    |

Override with `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD`, `SEED_STAFF_PASSWORD`.

## 5b. Running without a database

Sign-in must work in the front end even when the backend does not. The app
therefore falls back to **demo mode automatically whenever no database is
configured** — a fresh clone, a Vercel deployment without environment
variables, or a sandbox with no outbound network.

- The login screen lists three demo accounts; one click fills the form.
- A signed, httpOnly cookie (`emock_preview`, HMAC-SHA256) carries the session.
  The guards read it and return a synthetic profile + school, and pages use the
  deterministic dataset in `lib/demo/dataset.ts`.
- Every screen is marked **"Demo data"**, and nothing is ever written.

| Role | Email | Password |
| --- | --- | --- |
| School admin — Glory JHS | `admin@gloryjhs.edu.gh` | `Teacher123!` |
| Class teacher — JHS 1A | `yaw.mensah@gloryjhs.edu.gh` | `Teacher123!` |
| Super Admin | `superadmin@emock.app` | `SuperAdmin123!` |

### Required environment variables

Only two values are needed to connect a database:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

`NEXT_PUBLIC_APP_URL` (absolute links) and `SUPABASE_SERVICE_ROLE_KEY`
(privileged operations only) are **optional for sign-in**. Their absence never
switches the app into demo mode and never blocks authentication — a deployment
with just the two required values signs in normally.

### When a database *is* configured but unavailable

If the credentials are present but the project cannot be reached, sign-in no
longer reports "Incorrect email or password". A demo address still signs in
(a demo session can only ever reach demo data), and any other address is told
plainly that the database is unreachable, with a pointer to the demo accounts.
Pages that need the database show the setup guide instead of a stack trace; the
public pages keep working.

### Controlling it

`EMOCK_PREVIEW_MODE` overrides the automatic decision:

| Value | Behaviour |
| --- | --- |
| unset | Demo mode **on** when no Supabase credentials exist, off otherwise |
| `"true"` | Always on — useful for demos with a live database |
| `"false"` | Always off — a missing database shows the setup guide |

`EMOCK_PREVIEW_SECRET` signs the demo cookie (it falls back to
`SUPABASE_SERVICE_ROLE_KEY`, then to a development default). Demo sessions are
always rejected unless the signature verifies, so a browser cannot forge a role,
and only the three addresses above can ever obtain one.

## 6. Tests, lint, types

```bash
npm test           # Vitest unit tests (password rules, rate limiting, route guards, JWT/aal, ordinals)
                   # + RLS integration tests — auto-skipped unless TEST_SUPABASE_* is set
npm run typecheck  # tsc --noEmit (strict)
npm run lint       # ESLint
npm run format     # Prettier
```

Run the RLS isolation suite against a live database:

```bash
TEST_SUPABASE_URL=http://127.0.0.1:54321 \
TEST_SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key> \
npm test -- tests/integration
```

## 7. Vercel deployment

1. Push this repository to GitHub and **import it in Vercel** (framework: Next.js).
2. Add the environment variables from §4 to the Vercel project
   (Production + Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL` (e.g. `https://your-app.vercel.app`).
3. In Supabase → **Authentication → URL Configuration**, set the Site URL to your Vercel
   domain and add it to Redirect URLs.
4. Deploy. Every push to `main` auto-deploys.

Security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) are configured in
`next.config.ts`. Fonts are **self-hosted** (Inter, via `next/font/local`) — no runtime CDN.

## 8. Creating the first Super Admin (production)

Super Admin accounts are **never** created through the app UI (seed/SQL only) and must use
two-factor authentication (Phase 2 enforces TOTP enrolment at first login):

```sql
-- Run in the Supabase SQL editor (or `npx supabase db execute`)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(), 'authenticated', 'authenticated',
  'owner@yourdomain.com',
  crypt('ChangeMe123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Platform Owner","role":"SUPER_ADMIN"}',
  now(), now()
);
-- The handle_new_user() trigger creates the profile automatically.
```

Then sign in, set a strong password, and enrol TOTP (Settings → Security / MFA flow).

## 9. Project structure

```
app/                    # App Router routes (auth, dashboard, super-admin, verify, legal)
components/             # ui/ (shadcn-style), layout/, settings/, charts/ (later phases)
lib/
  supabase/             # server.ts, client.ts, middleware.ts, admin.ts, public.ts, database.types.ts
  auth/                 # roles, route guards, route-access decisions, server actions
  security/             # password rules, rate limiter, session/JWT helpers
supabase/
  migrations/           # SQL schema + RLS
  seed.sql              # demo schools/classes/students/scores
scripts/seed.ts         # demo auth users + Storage uploads (service role)
tests/                  # unit + RLS integration suites
middleware.ts           # session refresh + role/school/forced-password routing
```

## 10. Licence & support

Lifetime licence per school — **no renewal, no expiry**.
Developer contact (Call/WhatsApp): see the About page (placeholder number to be replaced).
Privacy Policy and Terms of Use live at `/privacy` and `/terms` — both are marked
_"to be reviewed by a legal professional"_ (Ghana Data Protection Act, 2012, Act 843).
