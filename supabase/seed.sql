-- ============================================================================
-- E-Mock demo seed (idempotent, DB-only)
--
-- Run BEFORE scripts/seed.ts:   supabase db reset   (or run in SQL editor)
-- Creates: 2 demo schools (proving data isolation), academic structure,
-- 9 subjects, 3 JHS 3 classes, 120 students each, 3 mock assessments with
-- paper components on Mock 2, score sheets in a mix of statuses (incl. one
-- overdue), realistic varied scores, report meta, verification codes,
-- grading scales, remark templates, a sample announcement and audit rows.
--
-- Auth users (Super Admin, admins, teachers) and Storage photos are created
-- by `npm run seed` (scripts/seed.ts) — run that afterwards.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Demo schools (fixed UUIDs so both seeds line up)
-- ---------------------------------------------------------------------------
insert into public.schools (
  id, name, motto, address, phone, email, region, district,
  status, joined_at, setup_completed_at, setup_step, session_timeout_minutes
) values (
  '11111111-1111-4111-8111-111111111111',
  'Glory JHS',
  'Education for Discipline',
  '12 Independence Avenue, Accra',
  '+233 20 000 0001',
  'info@gloryjhs.edu.gh',
  'Greater Accra',
  'Accra Metro',
  'ACTIVE',
  now() - interval '6 months',
  now() - interval '5 months',
  7, 30
) on conflict (id) do nothing;

insert into public.schools (
  id, name, motto, address, phone, email, region, district,
  status, joined_at, setup_completed_at, setup_step, session_timeout_minutes
) values (
  '22222222-2222-4222-8222-222222222222',
  'Hope Academy JHS',
  'Knowledge is Light',
  '45 School Road, Kumasi',
  '+233 20 000 0002',
  'info@hopejhs.edu.gh',
  'Ashanti',
  'Kumasi Metro',
  'ACTIVE',
  now() - interval '2 months',
  null, -- still completing the setup wizard (Step 3)
  3, 30
) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Grading scales (BECE style, editable per school)
-- ---------------------------------------------------------------------------
insert into public.grading_scales (school_id, min_score, max_score, grade, remark, is_pass)
select s.id, g.min_score, g.max_score, g.grade, g.remark, g.is_pass
from public.schools s
cross join (values
  (0::numeric,   34::numeric, 9, 'Lowest',   false),
  (35, 39, 8, 'Lower',        false),
  (40, 44, 7, 'Low',          false),
  (45, 49, 6, 'Low Average',  true),
  (50, 54, 5, 'Average',      true),
  (55, 59, 4, 'High Average', true),
  (60, 69, 3, 'High',         true),
  (70, 79, 2, 'Higher',       true),
  (80, 100, 1, 'Highest',     true)
) as g(min_score, max_score, grade, remark, is_pass)
on conflict (school_id, min_score) do nothing;

-- ---------------------------------------------------------------------------
-- Academic year & terms
-- ---------------------------------------------------------------------------
insert into public.academic_years (school_id, name, start_date, end_date, is_current)
select s.id, '2026/2027', date '2026-09-01', date '2027-07-31', true
from public.schools s
on conflict (school_id, name) do nothing;

insert into public.terms (school_id, academic_year_id, name, start_date, end_date, next_term_begins, is_current)
select s.id, y.id, t.name, t.sd, t.ed, t.ntb, t.cur
from public.schools s
join public.academic_years y on y.school_id = s.id and y.name = '2026/2027'
cross join (values
  ('Term 1', date '2026-09-01', date '2026-12-12', date '2027-01-06', true),
  ('Term 2', date '2027-01-06', date '2027-04-10', date '2027-05-04', false),
  ('Term 3', date '2027-05-04', date '2027-07-31', null,             false)
) as t(name, sd, ed, ntb, cur)
on conflict (school_id, academic_year_id, name) do nothing;

-- ---------------------------------------------------------------------------
-- Classes: three JHS 3 streams per school
-- ---------------------------------------------------------------------------
insert into public.classes (school_id, name, level)
select s.id, c.name, 3
from public.schools s
cross join (values ('JHS 3A'), ('JHS 3B'), ('JHS 3C')) as c(name)
on conflict (school_id, name) do nothing;

-- ---------------------------------------------------------------------------
-- Subjects: 4 core + 5 electives
-- ---------------------------------------------------------------------------
insert into public.subjects (school_id, name, code, type)
select s.id, sub.name, sub.code, sub.type
from public.schools s
cross join (values
  ('English Language',      'ENG', 'CORE'),
  ('Mathematics',           'MTH', 'CORE'),
  ('Integrated Science',    'SCI', 'CORE'),
  ('Social Studies',        'SST', 'CORE'),
  ('Information & Communication Technology', 'ICT', 'ELECTIVE'),
  ('French',                'FRE', 'ELECTIVE'),
  ('Ghanaian Language',     'GHL', 'ELECTIVE'),
  ('Creative Arts',         'CRT', 'ELECTIVE'),
  ('Religious Education',   'RME', 'ELECTIVE')
) as sub(name, code, type)
on conflict (school_id, name) do nothing;

insert into public.class_subjects (school_id, class_id, subject_id)
select cl.school_id, cl.id, sub.id
from public.classes cl
join public.subjects sub on sub.school_id = cl.school_id
on conflict (class_id, subject_id) do nothing;

-- ---------------------------------------------------------------------------
-- Students: 40 per class × 3 classes = 120 per school (placeholder photos are
-- uploaded by scripts/seed.ts)
-- ---------------------------------------------------------------------------
with name_pool as (
  select array[
    'Kwame','Kofi','Ama','Abena','Kojo','Yaw','Akua','Adwoa','Fiifi','Esi',
    'Nana','Kwabena','Afua','Naa','Selorm','Tetteh','Mensah','Owusu','Asante','Boateng',
    'Mensimah','Priscilla','Nkrumah','Osei','Quartey','Anku','Lartey','Nettey','Tagoe','Amoah',
    'Darko','Frimpong','Oppong','Yeboah','Bonsu','Duah','Antwi','Sarpong','Bediako','Addo'
  ] as first_names,
  array[
    'Mensah','Osei','Asante','Boateng','Owusu','Kumasi','Tetteh','Amoah','Darko','Frimpong',
    'Oppong','Yeboah','Bonsu','Duah','Antwi','Sarpong','Bediako','Addo','Lartey','Quartey',
    'Anku','Nettey','Tagoe','Appiah','Baidoo','Cudjoe','Dankwah','Eshun','Fosu','Gyamfi',
    'Hayford','Iddrisu','Jectey','Kyei','Mireku','Nartey','Opoku','Poku','Quarshie','Tutu'
  ] as last_names
),
numbers as (
  select generate_series(1, 40) as n
),
classes as (
  select id, school_id, name from public.classes
)
insert into public.students (
  school_id, student_id, first_name, middle_name, last_name, gender,
  date_of_birth, class_id, guardian_name, guardian_phone, status
)
select
  cl.school_id,
  'STU-2026-' || lpad(
    (row_number() over (partition by cl.school_id order by cl.name, num.n))::text, 4, '0'),
  np.first_names[1 + ((num.n * 7 + length(cl.name)) % 40)],
  null,
  np.last_names[1 + ((num.n * 13 + length(cl.name)) % 40)],
  case when num.n % 2 = 0 then 'F' else 'M' end,
  date '2011-01-01' + ((num.n * 17) % 400),
  cl.id,
  'Mr/Mrs ' || np.last_names[1 + ((num.n * 13 + length(cl.name)) % 40)],
  '02' || lpad((((num.n * 7919) % 90000000) + 10000000)::text, 8, '0'),
  'ACTIVE'
from public.classes cl
cross join numbers num
cross join name_pool np
on conflict (school_id, student_id) do nothing;

-- ---------------------------------------------------------------------------
-- Assessments: 3 mocks for Term 1 (Mock 1 deadline already passed → its one
-- remaining DRAFT sheet is OVERDUE)
-- ---------------------------------------------------------------------------
insert into public.assessments (school_id, term_id, type, name, score_entry_deadline)
select s.id, t.id, 'MOCK', a.name, now() + a.offset_days * interval '1 day'
from public.schools s
join public.terms t on t.school_id = s.id and t.name = 'Term 1' and t.is_current
cross join (values
  ('Mock 1', -10),
  ('Mock 2', 10),
  ('Mock 3', 45)
) as a(name, offset_days)
on conflict (school_id, term_id, name) do nothing;

-- Paper components on Mock 2 for English & Mathematics (Paper 1 40 / Paper 2 60)
insert into public.paper_components (school_id, assessment_id, subject_id, name, max_mark, "order")
select asm.school_id, asm.id, sub.id, pc.name, pc.max_mark, pc."order"
from public.assessments asm
join public.subjects sub
  on sub.school_id = asm.school_id
 and sub.name in ('English Language', 'Mathematics')
cross join (values
  ('Paper 1 – Objective', 40::numeric, 1),
  ('Paper 2 – Theory',    60::numeric, 2)
) as pc(name, max_mark, "order")
where asm.name = 'Mock 2'
on conflict (school_id, assessment_id, subject_id, name) do nothing;

-- ---------------------------------------------------------------------------
-- Score sheets (27 per assessment = 3 classes × 9 subjects)
--   Mock 1: 26 APPROVED + 1 DRAFT  → the DRAFT is OVERDUE (deadline passed)
--   Mock 2: 24 APPROVED + 2 SUBMITTED + 1 RETURNED
--   Mock 3: 27 DRAFT (not started yet, deadline in 45 days)
-- ---------------------------------------------------------------------------
insert into public.score_sheets (school_id, assessment_id, class_id, subject_id, status, return_comment)
select
  cl.school_id,
  asm.id,
  cl.id,
  sub.id,
  case
    when asm.name = 'Mock 1' and sub.name = 'Creative Arts' and cl.name = 'JHS 3C' then 'DRAFT'
    when asm.name = 'Mock 2' and sub.name = 'French' and cl.name = 'JHS 3A' then 'RETURNED'
    when asm.name = 'Mock 2' and sub.name = 'Religious Education' and cl.name in ('JHS 3B','JHS 3C') then 'SUBMITTED'
    when asm.name = 'Mock 3' then 'DRAFT'
    else 'APPROVED'
  end as status,
  case
    when asm.name = 'Mock 2' and sub.name = 'French' and cl.name = 'JHS 3A'
      then 'Missing marks for 3 students — please complete and resubmit.'
  end
from public.classes cl
join public.assessments asm on asm.school_id = cl.school_id
join public.subjects sub on sub.school_id = cl.school_id
where asm.name in ('Mock 1', 'Mock 2', 'Mock 3')
on conflict (school_id, assessment_id, class_id, subject_id) do nothing;

-- ---------------------------------------------------------------------------
-- Scores for Mock 1 & Mock 2 (deterministic varied data), Mock 3 for JHS 3A.
-- total = 30% class + 70% exam; grade follows the BECE scale.
-- ---------------------------------------------------------------------------
with grid as (
  select
    st.id as student_id,
    st.school_id,
    st.class_id,
    sub.id as subject_id,
    sub.name as subject_name,
    asm.id as assessment_id,
    sh.id as sheet_id,
    abs(hashtext(st.id::text || sub.id::text || asm.id::text) % 100000000) as h
  from public.students st
  join public.subjects sub on sub.school_id = st.school_id
  join public.assessments asm on asm.school_id = st.school_id
  join public.score_sheets sh
    on sh.school_id = st.school_id
   and sh.assessment_id = asm.id
   and sh.class_id = st.class_id
   and sh.subject_id = sub.id
  where asm.name in ('Mock 1', 'Mock 2')
     or (asm.name = 'Mock 3' and st.class_id = (
           select id from public.classes c
           where c.school_id = st.school_id and c.name = 'JHS 3A'))
),
base as (
  select
    g.*,
    20 + (g.h % 61) as exam_score,                         -- 20..80
    least(100, greatest(0, 22 + ((g.h / 7) % 59))) as class_score  -- 22..80
  from grid g
),
scores as (
  select
    b.*,
    case when b.h % 100 < 2 then true else false end as is_absent, -- ~2% absent
    round((0.3 * b.class_score + 0.7 * b.exam_score)::numeric, 2) as total_score
  from base b
)
insert into public.scores (
  school_id, student_id, subject_id, assessment_id, score_sheet_id,
  class_score, component_scores, exam_score, total_score, grade, grade_remark,
  subject_position, is_absent
)
select
  s.school_id,
  s.student_id,
  s.subject_id,
  s.assessment_id,
  s.sheet_id,
  case when s.is_absent then null else s.class_score end,
  case
    when s.is_absent then '{}'::jsonb
    when s.subject_name in ('English Language', 'Mathematics') and s.assessment_id in (
      select id from public.assessments where name = 'Mock 2'
    ) then jsonb_build_object(
      (select id from public.paper_components pc
        where pc.assessment_id = s.assessment_id and pc.subject_id = s.subject_id
          and pc."order" = 1 limit 1), round(s.exam_score * 0.4),
      (select id from public.paper_components pc
        where pc.assessment_id = s.assessment_id and pc.subject_id = s.subject_id
          and pc."order" = 2 limit 1), round(s.exam_score * 0.6)
    )
    else '{}'::jsonb
  end,
  case when s.is_absent then null else s.exam_score end,
  case when s.is_absent then null else s.total_score end,
  case
    when s.is_absent then null
    when s.total_score >= 80 then 1
    when s.total_score >= 70 then 2
    when s.total_score >= 60 then 3
    when s.total_score >= 55 then 4
    when s.total_score >= 50 then 5
    when s.total_score >= 45 then 6
    when s.total_score >= 40 then 7
    when s.total_score >= 35 then 8
    else 9
  end,
  case
    when s.is_absent then 'Absent'
    when s.total_score >= 80 then 'Highest'
    when s.total_score >= 70 then 'Higher'
    when s.total_score >= 60 then 'High'
    when s.total_score >= 55 then 'High Average'
    when s.total_score >= 50 then 'Average'
    when s.total_score >= 45 then 'Low Average'
    when s.total_score >= 40 then 'Low'
    when s.total_score >= 35 then 'Lower'
    else 'Lowest'
  end,
  null,
  s.is_absent
from scores s
on conflict (student_id, subject_id, assessment_id) do nothing;

-- Subject positions (rank with ties: 1,2,2,4)
update public.scores sc
set subject_position = r.rn
from (
  select
    s.id,
    rank() over (
      partition by st.class_id, s.subject_id, s.assessment_id
      order by s.total_score desc nulls last
    ) as rn
  from public.scores s
  join public.students st on st.id = s.student_id
  where s.is_absent = false and s.total_score is not null
) r
where r.id = sc.id and sc.subject_position is distinct from r.rn;

-- ---------------------------------------------------------------------------
-- Report meta for Mock 2 (attendance, conduct, default remarks)
-- ---------------------------------------------------------------------------
insert into public.report_meta (
  school_id, student_id, assessment_id,
  attendance_present, attendance_total, conduct, attitude, interest,
  class_teacher_remark, head_teacher_remark, promoted_to, is_approved
)
select
  st.school_id,
  st.id,
  asm.id,
  68 + (abs(hashtext(st.id::text) % 13)), -- 68..80 of 80
  80,
  case when abs(hashtext(st.id::text || 'c') % 10) < 8 then 'Good' else 'Excellent' end,
  case when abs(hashtext(st.id::text || 'a') % 10) < 7 then 'Good' else 'Excellent' end,
  'Sciences',
  'A dedicated student who participates actively in class.',
  'Keep working hard and aim higher.',
  'JHS 3 (Promoted)',
  (select count(*) = 0 from public.score_sheets sh
    where sh.assessment_id = asm.id and sh.status <> 'APPROVED')
from public.students st
join public.assessments asm on asm.school_id = st.school_id and asm.name = 'Mock 2'
on conflict (student_id, assessment_id) do nothing;

-- ---------------------------------------------------------------------------
-- Report verification codes (2 genuine, 1 revoked) so /verify demos immediately
-- ---------------------------------------------------------------------------
insert into public.report_verifications (
  school_id, student_id, assessment_id, verification_code, snapshot, is_revoked, issued_at
)
select
  st.school_id,
  st.id,
  asm.id,
  v.code,
  jsonb_build_object(
    'studentName', st.first_name || ' ' || st.last_name,
    'class', cl.name,
    'term', 'Term 1',
    'assessment', 'Mock 2',
    'aggregate', 12 + (abs(hashtext(st.id::text) % 20)),
    'average', round((55 + (abs(hashtext(st.id::text || 'avg') % 30)))::numeric, 1),
    'position', 1 + (abs(hashtext(st.id::text || 'pos') % 40)),
    'issuedAt', now()
  ),
  v.revoked,
  now() - interval '3 days'
from public.students st
join public.classes cl on cl.id = st.class_id
join public.assessments asm on asm.school_id = st.school_id and asm.name = 'Mock 2'
cross join (values
  ('GLRYM2026A', false),
  ('GLRYM2026B', false),
  ('GLRYM2026X', true)
) as v(code, revoked)
where st.student_id = 'STU-2026-0001'
on conflict (verification_code) do nothing;

-- ---------------------------------------------------------------------------
-- Remark templates (rule bank, several variations per band)
-- ---------------------------------------------------------------------------
insert into public.remark_templates (school_id, scope, min_aggregate, max_aggregate, remark)
select s.id, r.scope, r.min_agg, r.max_agg, r.remark
from public.schools s
cross join (values
  ('CLASS_TEACHER', 6, 12,  'Excellent performance — keep it up!'),
  ('CLASS_TEACHER', 6, 12,  'A wonderful effort; you should be proud of this result.'),
  ('CLASS_TEACHER', 13, 20, 'Good work. With a little more effort you can do even better.'),
  ('CLASS_TEACHER', 13, 20, 'Steady progress. Focus on your weakest subject next term.'),
  ('CLASS_TEACHER', 21, 30, 'Fair performance. Greater discipline in study habits is needed.'),
  ('CLASS_TEACHER', 21, 30, 'You can do better — prepare more thoroughly for tests.'),
  ('CLASS_TEACHER', 31, 54, 'Disappointing. Please meet your teachers for extra support.'),
  ('HEAD_TEACHER', 6, 12,   'A stellar performance. Congratulations to student and parents.'),
  ('HEAD_TEACHER', 13, 20,  'Well done. Continue in this vein of steady improvement.'),
  ('HEAD_TEACHER', 21, 30,  'Moderate performance — more regular study is required.'),
  ('HEAD_TEACHER', 31, 54,  'Serious attention needed. Let us work together to improve.')
) as r(scope, min_agg, max_agg, remark)
where not exists (
  select 1 from public.remark_templates rt
  where rt.school_id = s.id and rt.scope = r.scope and rt.min_aggregate = r.min_agg
    and rt.remark = r.remark
);

-- ---------------------------------------------------------------------------
-- Sample announcement (all schools)
-- ---------------------------------------------------------------------------
insert into public.announcements (id, title, body, type, starts_at, ends_at, target_school_ids, created_by)
values (
  '33333333-3333-4333-8333-333333333333',
  'Welcome to E-Mock Analysis!',
  'Tip: finish your school setup (Settings → Setup) to unlock report cards. Mock 2 score entry closes in 10 days — submit your sheets on time to avoid the overdue flag.',
  'INFO',
  now() - interval '1 day',
  null,
  '{}',
  null
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Sample audit rows
-- ---------------------------------------------------------------------------
insert into public.audit_logs (id, school_id, actor_id, action, entity, entity_id, after, created_at)
values (
  '44444444-4444-4444-8444-444444444444',
  '11111111-1111-4111-8111-111111111111',
  null, 'SEED_DEMO_DATA_CREATED', 'schools',
  '11111111-1111-4111-8111-111111111111',
  jsonb_build_object('note', 'Demo data seeded via supabase/seed.sql'),
  now()
) on conflict (id) do nothing;
