-- ============================================================================
-- E-Mock Analysis & Report Card Management System
-- Phase 1: initial schema, helpers, RLS (multi-school isolation), storage.
--
-- Conventions
--   * UUID primary keys, created_at/updated_at on every table
--   * Every school-owned table carries a non-null school_id (except the
--     platform tables: schools, announcements, announcement_dismissals)
--   * RLS uses the SECURITY DEFINER helpers current_school_id() / is_super_admin()
--   * Status columns are text + CHECK constraints (portable, easy to migrate)
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Platform: one row per school (also acts as the tenant root for storage paths)
create table public.schools (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  motto                text,
  address              text,
  phone                text,
  email                text,
  logo                 text, -- storage path: school-assets/{school_id}/logo.png
  head_teacher_name    text,
  head_teacher_signature text, -- storage path
  school_stamp         text, -- storage path
  region               text,
  district             text,
  status               text not null default 'ACTIVE'
                       check (status in ('ACTIVE', 'SUSPENDED')),
  suspension_reason    text,
  joined_at            timestamptz not null default now(),
  setup_completed_at   timestamptz,
  setup_step           integer not null default 0, -- 0=not started, 1..7 wizard steps
  require_2fa          boolean not null default false, -- school admins must enrol in TOTP
  session_timeout_minutes integer not null default 30,
  -- computation settings (Settings → grading)
  score_weight_class   numeric(5,2) not null default 30,
  score_weight_exam    numeric(5,2) not null default 70,
  core_subjects        text[] not null default
                       array['English Language','Mathematics','Integrated Science','Social Studies'],
  best_n_electives     integer not null default 2,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger schools_updated_at before update on public.schools
  for each row execute function public.set_updated_at();
create index schools_status_idx on public.schools (status);

-- Profiles: linked 1:1 to auth.users (created by trigger on sign-up)
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  full_name            text not null default '',
  role                 text not null default 'CLASS_TEACHER'
                       check (role in ('SUPER_ADMIN','ADMIN','CLASS_TEACHER','SUBJECT_TEACHER')),
  school_id            uuid references public.schools (id) on delete cascade,
  is_active            boolean not null default true,
  must_change_password boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- school_id is null only for Super Admins
  constraint school_id_null_for_super_admin check (
    (role = 'SUPER_ADMIN' and school_id is null)
    or (role <> 'SUPER_ADMIN')
  )
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create index profiles_school_id_idx on public.profiles (school_id);
create index profiles_role_idx on public.profiles (role);

-- Academic years & terms
create table public.academic_years (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.schools (id) on delete cascade,
  name       text not null, -- e.g. 2026/2027
  start_date date,
  end_date   date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, name)
);
create trigger academic_years_updated_at before update on public.academic_years
  for each row execute function public.set_updated_at();
create index academic_years_school_id_idx on public.academic_years (school_id);

create table public.terms (
  id                 uuid primary key default gen_random_uuid(),
  school_id          uuid not null references public.schools (id) on delete cascade,
  academic_year_id   uuid not null references public.academic_years (id) on delete cascade,
  name               text not null, -- Term 1 | Term 2 | Term 3
  start_date         date,
  end_date           date,
  next_term_begins   date,
  is_current         boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (school_id, academic_year_id, name)
);
create trigger terms_updated_at before update on public.terms
  for each row execute function public.set_updated_at();
create index terms_school_id_idx on public.terms (school_id);
create index terms_academic_year_id_idx on public.terms (academic_year_id);

-- Classes (streams)
create table public.classes (
  id               uuid primary key default gen_random_uuid(),
  school_id        uuid not null references public.schools (id) on delete cascade,
  name             text not null, -- JHS 1A
  level            integer not null, -- 1..3 (JHS level)
  class_teacher_id uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (school_id, name)
);
create trigger classes_updated_at before update on public.classes
  for each row execute function public.set_updated_at();
create index classes_school_id_idx on public.classes (school_id);
create index classes_class_teacher_id_idx on public.classes (class_teacher_id);

-- Subjects
create table public.subjects (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.schools (id) on delete cascade,
  name       text not null,
  code       text,
  type       text not null default 'CORE' check (type in ('CORE','ELECTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, name)
);
create trigger subjects_updated_at before update on public.subjects
  for each row execute function public.set_updated_at();
create index subjects_school_id_idx on public.subjects (school_id);

-- Class ↔ Subject ↔ Teacher assignments
create table public.class_subjects (
  id                 uuid primary key default gen_random_uuid(),
  school_id          uuid not null references public.schools (id) on delete cascade,
  class_id           uuid not null references public.classes (id) on delete cascade,
  subject_id         uuid not null references public.subjects (id) on delete cascade,
  subject_teacher_id uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (class_id, subject_id)
);
create trigger class_subjects_updated_at before update on public.class_subjects
  for each row execute function public.set_updated_at();
create index class_subjects_school_id_idx on public.class_subjects (school_id);
create index class_subjects_class_id_idx on public.class_subjects (class_id);
create index class_subjects_subject_id_idx on public.class_subjects (subject_id);
create index class_subjects_teacher_idx on public.class_subjects (subject_teacher_id);

-- Students
create table public.students (
  id              uuid primary key default gen_random_uuid(),
  school_id       uuid not null references public.schools (id) on delete cascade,
  student_id      text not null, -- STU-2026-0001 (unique per school, may repeat across schools)
  first_name      text not null,
  middle_name     text,
  last_name       text not null,
  gender          text not null check (gender in ('M','F')),
  date_of_birth   date,
  passport_photo  text, -- storage path: student-photos/{school_id}/...
  class_id        uuid references public.classes (id) on delete set null,
  guardian_name   text,
  guardian_phone  text,
  status          text not null default 'ACTIVE'
                  check (status in ('ACTIVE','WITHDRAWN','GRADUATED')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (school_id, student_id)
);
create trigger students_updated_at before update on public.students
  for each row execute function public.set_updated_at();
create index students_school_id_idx on public.students (school_id);
create index students_class_id_idx on public.students (class_id);

-- Assessments (SBA terminal / Mock)
create table public.assessments (
  id                  uuid primary key default gen_random_uuid(),
  school_id           uuid not null references public.schools (id) on delete cascade,
  term_id             uuid not null references public.terms (id) on delete cascade,
  type                text not null check (type in ('SBA_TERMINAL','MOCK')),
  name                text not null, -- "Mock 1", "End of Term 1"
  score_entry_deadline timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (school_id, term_id, name)
);
create trigger assessments_updated_at before update on public.assessments
  for each row execute function public.set_updated_at();
create index assessments_school_id_idx on public.assessments (school_id);
create index assessments_term_id_idx on public.assessments (term_id);

-- Paper components (per assessment per subject), e.g. Paper 1 – Objective (40)
create table public.paper_components (
  id           uuid primary key default gen_random_uuid(),
  school_id    uuid not null references public.schools (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  subject_id   uuid not null references public.subjects (id) on delete cascade,
  name         text not null,
  max_mark     numeric(6,2) not null check (max_mark > 0),
  "order"      integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (school_id, assessment_id, subject_id, name)
);
create trigger paper_components_updated_at before update on public.paper_components
  for each row execute function public.set_updated_at();
create index paper_components_school_id_idx on public.paper_components (school_id);
create index paper_components_assessment_subject_idx
  on public.paper_components (assessment_id, subject_id);

-- Score sheets: one per class-subject per assessment, drives the approval workflow
create table public.score_sheets (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid not null references public.schools (id) on delete cascade,
  assessment_id  uuid not null references public.assessments (id) on delete cascade,
  class_id       uuid not null references public.classes (id) on delete cascade,
  subject_id     uuid not null references public.subjects (id) on delete cascade,
  status         text not null default 'DRAFT'
                 check (status in ('DRAFT','SUBMITTED','APPROVED','RETURNED')),
  submitted_by   uuid references public.profiles (id) on delete set null,
  submitted_at   timestamptz,
  reviewed_by    uuid references public.profiles (id) on delete set null,
  reviewed_at    timestamptz,
  return_comment text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (school_id, assessment_id, class_id, subject_id)
);
create trigger score_sheets_updated_at before update on public.score_sheets
  for each row execute function public.set_updated_at();
create index score_sheets_school_id_idx on public.score_sheets (school_id);
create index score_sheets_status_idx on public.score_sheets (status);
create index score_sheets_assessment_idx on public.score_sheets (assessment_id);

-- Scores (one row per student/subject/assessment)
create table public.scores (
  id               uuid primary key default gen_random_uuid(),
  school_id        uuid not null references public.schools (id) on delete cascade,
  student_id       uuid not null references public.students (id) on delete cascade,
  subject_id       uuid not null references public.subjects (id) on delete cascade,
  assessment_id    uuid not null references public.assessments (id) on delete cascade,
  score_sheet_id   uuid references public.score_sheets (id) on delete cascade,
  class_score      numeric(5,2), -- SBA / classwork component
  component_scores jsonb not null default '{}'::jsonb, -- { componentId: mark }
  exam_score       numeric(5,2),
  total_score      numeric(6,2),
  grade            integer check (grade between 1 and 9),
  grade_remark     text,
  subject_position integer,
  is_absent        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (student_id, subject_id, assessment_id)
);
create trigger scores_updated_at before update on public.scores
  for each row execute function public.set_updated_at();
create index scores_school_id_idx on public.scores (school_id);
create index scores_student_id_idx on public.scores (student_id);
create index scores_assessment_id_idx on public.scores (assessment_id);
create index scores_score_sheet_id_idx on public.scores (score_sheet_id);

-- Report meta: per student per assessment
create table public.report_meta (
  id                  uuid primary key default gen_random_uuid(),
  school_id           uuid not null references public.schools (id) on delete cascade,
  student_id          uuid not null references public.students (id) on delete cascade,
  assessment_id       uuid not null references public.assessments (id) on delete cascade,
  attendance_present  integer,
  attendance_total    integer,
  conduct             text,
  attitude            text,
  interest            text,
  class_teacher_remark text,
  head_teacher_remark text,
  promoted_to         text,
  is_approved         boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (student_id, assessment_id)
);
create trigger report_meta_updated_at before update on public.report_meta
  for each row execute function public.set_updated_at();
create index report_meta_school_id_idx on public.report_meta (school_id);

-- Report verification: QR code + snapshot for the public /verify page
create table public.report_verifications (
  id                uuid primary key default gen_random_uuid(),
  school_id         uuid not null references public.schools (id) on delete cascade,
  student_id        uuid not null references public.students (id) on delete cascade,
  assessment_id     uuid not null references public.assessments (id) on delete cascade,
  verification_code text not null unique, -- 10-char non-guessable
  snapshot          jsonb not null, -- name, class, school, term, aggregate, average, position, issuedAt
  is_revoked        boolean not null default false,
  revoked_at        timestamptz,
  issued_at         timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger report_verifications_updated_at before update on public.report_verifications
  for each row execute function public.set_updated_at();
create index report_verifications_school_id_idx on public.report_verifications (school_id);

-- Grading scale (BECE style default, editable per school)
create table public.grading_scales (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.schools (id) on delete cascade,
  min_score  numeric(5,2) not null check (min_score >= 0),
  max_score  numeric(5,2) not null check (max_score <= 100),
  grade      integer not null check (grade between 1 and 9),
  remark     text not null,
  is_pass    boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (min_score <= max_score),
  unique (school_id, min_score)
);
create trigger grading_scales_updated_at before update on public.grading_scales
  for each row execute function public.set_updated_at();
create index grading_scales_school_id_idx on public.grading_scales (school_id);

-- Remark templates (rule bank, several variations per band)
create table public.remark_templates (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid not null references public.schools (id) on delete cascade,
  scope          text not null check (scope in ('CLASS_TEACHER','HEAD_TEACHER')),
  min_aggregate  integer,
  max_aggregate  integer,
  min_average    numeric(5,2),
  max_average    numeric(5,2),
  min_trend      integer, -- score delta vs previous assessment (points)
  max_trend      integer,
  remark         text not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger remark_templates_updated_at before update on public.remark_templates
  for each row execute function public.set_updated_at();
create index remark_templates_school_id_idx on public.remark_templates (school_id);

-- Platform: announcements shown as dismissible banners on school dashboards
create table public.announcements (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  body              text not null,
  type              text not null default 'INFO'
                    check (type in ('INFO','MAINTENANCE','NEW_FEATURE')),
  starts_at         timestamptz not null default now(),
  ends_at           timestamptz,
  target_school_ids uuid[] not null default '{}', -- empty array = all schools
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

create table public.announcement_dismissals (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  announcement_id  uuid not null references public.announcements (id) on delete cascade,
  created_at       timestamptz not null default now(),
  unique (user_id, announcement_id)
);

-- Audit log: immutable (no UPDATE/DELETE policies). Scores, approvals, super admin actions.
create table public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid references public.schools (id) on delete cascade, -- null = platform action
  actor_id   uuid references auth.users (id) on delete set null,
  action     text not null, -- e.g. SCORE_UPDATED, SHEET_APPROVED, SCHOOL_SUSPENDED
  entity     text not null, -- e.g. scores, score_sheets, schools
  entity_id  uuid,
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_school_id_idx on public.audit_logs (school_id);
create index audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- Auth helpers (SECURITY DEFINER so RLS policies can read profiles safely)
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'SUPER_ADMIN'
  );
$$;

create or replace function public.current_school_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_profile_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Writes are blocked for members of suspended schools (read stays allowed).
create or replace function public.current_school_is_active()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.schools s
    where s.id = current_school_id() and s.status = 'ACTIVE'
  );
$$;

revoke all on function public.is_super_admin() from public;
revoke all on function public.current_school_id() from public;
revoke all on function public.current_profile_role() from public;
revoke all on function public.current_school_is_active() from public;
grant execute on function public.is_super_admin() to authenticated, service_role;
grant execute on function public.current_school_id() to authenticated, service_role;
grant execute on function public.current_profile_role() to authenticated, service_role;
grant execute on function public.current_school_is_active() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Sign-up trigger: create a profile row automatically
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, school_id, must_change_password)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'CLASS_TEACHER')::text,
    nullif(new.raw_user_meta_data ->> 'school_id', '')::uuid,
    coalesce((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.academic_years enable row level security;
alter table public.terms enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.class_subjects enable row level security;
alter table public.students enable row level security;
alter table public.assessments enable row level security;
alter table public.paper_components enable row level security;
alter table public.score_sheets enable row level security;
alter table public.scores enable row level security;
alter table public.report_meta enable row level security;
alter table public.report_verifications enable row level security;
alter table public.grading_scales enable row level security;
alter table public.remark_templates enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_dismissals enable row level security;
alter table public.audit_logs enable row level security;

-- schools -------------------------------------------------------------------
create policy "schools: super admin all" on public.schools
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "schools: member read own" on public.schools
  for select to authenticated
  using (id = public.current_school_id());

create policy "schools: member update own" on public.schools
  for update to authenticated
  using (id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
         and public.current_school_is_active())
  with check (id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
              and public.current_school_is_active());

-- profiles ------------------------------------------------------------------
create policy "profiles: super admin read all" on public.profiles
  for select to authenticated
  using (public.is_super_admin());

create policy "profiles: read own and school" on public.profiles
  for select to authenticated
  using (id = auth.uid() or school_id = public.current_school_id());

-- Role and school membership are never updatable from the browser: these
-- columns are revoked from `authenticated` (account management goes through
-- server actions using the service role key, which bypasses RLS entirely).
-- This also prevents self-escalation to SUPER_ADMIN, re-activating a suspended
-- account, or skipping the forced password change via a direct UPDATE.
revoke update (role, school_id, is_active, must_change_password) on public.profiles from authenticated;

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: school admin update school users" on public.profiles
  for update to authenticated
  using (school_id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
         and public.current_school_is_active())
  with check (school_id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
              and public.current_school_is_active());

create policy "profiles: school admin create users" on public.profiles
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
              and public.current_school_is_active());

create policy "profiles: super admin create" on public.profiles
  for insert to authenticated
  with check (public.is_super_admin());

create policy "profiles: super admin delete" on public.profiles
  for delete to authenticated
  using (public.is_super_admin());

create policy "profiles: school admin delete users" on public.profiles
  for delete to authenticated
  using (school_id = public.current_school_id() and public.current_profile_role() = 'ADMIN'
         and public.current_school_is_active());

-- ---------------------------------------------------------------------------
-- Generic school-tenant policies for every school-owned table.
-- Read:  super admin (all) or members of the school.
-- Write: members of an ACTIVE school only (super admin writes everywhere).
-- ---------------------------------------------------------------------------
create policy "years: tenant rw" on public.academic_years for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "terms: tenant rw" on public.terms for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "classes: tenant rw" on public.classes for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "subjects: tenant rw" on public.subjects for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "class_subjects: tenant rw" on public.class_subjects for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "students: tenant rw" on public.students for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "assessments: tenant rw" on public.assessments for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "paper_components: tenant rw" on public.paper_components for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "score_sheets: tenant rw" on public.score_sheets for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "scores: tenant rw" on public.scores for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "report_meta: tenant rw" on public.report_meta for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "report_verifications: tenant rw" on public.report_verifications for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "grading_scales: tenant rw" on public.grading_scales for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

create policy "remark_templates: tenant rw" on public.remark_templates for all to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id())
  with check (public.is_super_admin()
              or (school_id = public.current_school_id() and public.current_school_is_active()));

-- announcements -------------------------------------------------------------
create policy "announcements: read targeted" on public.announcements
  for select to authenticated
  using (
    public.is_super_admin()
    or target_school_ids = '{}'
    or public.current_school_id() = any (target_school_ids)
  );

create policy "announcements: super admin write" on public.announcements
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- announcement_dismissals ---------------------------------------------------
create policy "dismissals: own read" on public.announcement_dismissals
  for select to authenticated using (user_id = auth.uid());

create policy "dismissals: own insert" on public.announcement_dismissals
  for insert to authenticated with check (user_id = auth.uid());

create policy "dismissals: own delete" on public.announcement_dismissals
  for delete to authenticated using (user_id = auth.uid());

create policy "dismissals: super admin read" on public.announcement_dismissals
  for select to authenticated using (public.is_super_admin());

-- audit_logs (append-only) --------------------------------------------------
create policy "audit: school read" on public.audit_logs
  for select to authenticated
  using (public.is_super_admin() or school_id = public.current_school_id());

create policy "audit: school insert own" on public.audit_logs
  for insert to authenticated
  with check (
    (school_id = public.current_school_id() and public.current_school_is_active())
    or (school_id is null and public.is_super_admin())
  );

-- ---------------------------------------------------------------------------
-- Storage: private buckets + per-school object policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('student-photos', 'student-photos', false, 5242880), -- 5 MB
  ('school-assets', 'school-assets', false, 5242880)
on conflict (id) do nothing;

create policy "storage: school members read own school files" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('student-photos', 'school-assets')
    and (
      public.is_super_admin()
      or (storage.foldername(name))[1] = public.current_school_id()::text
    )
  );

create policy "storage: school members write own school files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('student-photos', 'school-assets')
    and public.current_school_is_active()
    and (storage.foldername(name))[1] = public.current_school_id()::text
  );

create policy "storage: school members update own school files" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('student-photos', 'school-assets')
    and public.current_school_is_active()
    and (storage.foldername(name))[1] = public.current_school_id()::text
  )
  with check (
    bucket_id in ('student-photos', 'school-assets')
    and public.current_school_is_active()
    and (storage.foldername(name))[1] = public.current_school_id()::text
  );

create policy "storage: school members delete own school files" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('student-photos', 'school-assets')
    and public.current_school_is_active()
    and (storage.foldername(name))[1] = public.current_school_id()::text
  );

create policy "storage: super admin read all school files" on storage.objects
  for select to authenticated
  using (public.is_super_admin() and bucket_id in ('student-photos', 'school-assets'));

-- ---------------------------------------------------------------------------
-- Public report verification RPC (no login). Returns only the summary snapshot
-- for non-revoked codes; the app rate-limits calls per IP (lib/security).
-- ---------------------------------------------------------------------------
create or replace function public.verify_report_code(p_code text)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select rv.snapshot || jsonb_build_object('schoolName', s.name)
  from public.report_verifications rv
  join public.schools s on s.id = rv.school_id
  where rv.verification_code = p_code
    and rv.is_revoked = false
  limit 1;
$$;

revoke all on function public.verify_report_code(text) from public;
grant execute on function public.verify_report_code(text) to anon, authenticated, service_role;
