// Hand-written Supabase Database types, mirroring
// supabase/migrations/20261209000001_initial_schema.sql.
// Regenerate with `supabase gen types typescript` once the CLI + a project are
// available and replace this file; the shapes below are kept in sync manually.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type RowBase = { id: string; created_at: string; updated_at: string };
type NewRow<T extends RowBase> = Omit<T, "id" | "created_at" | "updated_at"> &
  Partial<Pick<T, "id" | "created_at" | "updated_at">>;
type Patch<T> = Partial<T>;

export type School = RowBase & {
  name: string;
  motto: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo: string | null;
  head_teacher_name: string | null;
  head_teacher_signature: string | null;
  school_stamp: string | null;
  region: string | null;
  district: string | null;
  status: "ACTIVE" | "SUSPENDED";
  suspension_reason: string | null;
  joined_at: string;
  setup_completed_at: string | null;
  setup_step: number;
  require_2fa: boolean;
  session_timeout_minutes: number;
  score_weight_class: number;
  score_weight_exam: number;
  core_subjects: string[];
  best_n_electives: number;
};

export type ProfileRole = "SUPER_ADMIN" | "ADMIN" | "CLASS_TEACHER" | "SUBJECT_TEACHER";

export type Profile = RowBase & {
  id: string;
  full_name: string;
  role: ProfileRole;
  school_id: string | null;
  is_active: boolean;
  must_change_password: boolean;
};

export type AcademicYear = RowBase & {
  school_id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
};

export type Term = RowBase & {
  school_id: string;
  academic_year_id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  next_term_begins: string | null;
  is_current: boolean;
};

export type ClassRow = RowBase & {
  school_id: string;
  name: string;
  level: number;
  class_teacher_id: string | null;
};

export type Subject = RowBase & {
  school_id: string;
  name: string;
  code: string | null;
  type: "CORE" | "ELECTIVE";
};

export type ClassSubject = RowBase & {
  school_id: string;
  class_id: string;
  subject_id: string;
  subject_teacher_id: string | null;
};

export type Student = RowBase & {
  school_id: string;
  student_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  gender: "M" | "F";
  date_of_birth: string | null;
  passport_photo: string | null;
  class_id: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  status: "ACTIVE" | "WITHDRAWN" | "GRADUATED";
};

export type Assessment = RowBase & {
  school_id: string;
  term_id: string;
  type: "SBA_TERMINAL" | "MOCK";
  name: string;
  score_entry_deadline: string | null;
};

export type PaperComponent = RowBase & {
  school_id: string;
  assessment_id: string;
  subject_id: string;
  name: string;
  max_mark: number;
  order: number;
};

export type ScoreSheetStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "RETURNED";

export type ScoreSheet = RowBase & {
  school_id: string;
  assessment_id: string;
  class_id: string;
  subject_id: string;
  status: ScoreSheetStatus;
  submitted_by: string | null;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  return_comment: string | null;
};

export type Score = RowBase & {
  school_id: string;
  student_id: string;
  subject_id: string;
  assessment_id: string;
  score_sheet_id: string | null;
  class_score: number | null;
  component_scores: Json;
  exam_score: number | null;
  total_score: number | null;
  grade: number | null;
  grade_remark: string | null;
  subject_position: number | null;
  is_absent: boolean;
};

export type ReportMeta = RowBase & {
  school_id: string;
  student_id: string;
  assessment_id: string;
  attendance_present: number | null;
  attendance_total: number | null;
  conduct: string | null;
  attitude: string | null;
  interest: string | null;
  class_teacher_remark: string | null;
  head_teacher_remark: string | null;
  promoted_to: string | null;
  is_approved: boolean;
};

export type ReportVerification = {
  id: string;
  school_id: string;
  student_id: string;
  assessment_id: string;
  verification_code: string;
  snapshot: Json;
  is_revoked: boolean;
  revoked_at: string | null;
  issued_at: string;
  created_at: string;
  updated_at: string;
};

export type GradingScale = RowBase & {
  school_id: string;
  min_score: number;
  max_score: number;
  grade: number;
  remark: string;
  is_pass: boolean;
};

export type RemarkTemplate = RowBase & {
  school_id: string;
  scope: "CLASS_TEACHER" | "HEAD_TEACHER";
  min_aggregate: number | null;
  max_aggregate: number | null;
  min_average: number | null;
  max_average: number | null;
  min_trend: number | null;
  max_trend: number | null;
  remark: string;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  type: "INFO" | "MAINTENANCE" | "NEW_FEATURE";
  starts_at: string;
  ends_at: string | null;
  target_school_ids: string[];
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AnnouncementDismissal = {
  id: string;
  user_id: string;
  announcement_id: string;
  created_at: string;
};

export type AuditLog = {
  id: string;
  school_id: string | null;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: Json | null;
  after: Json | null;
  created_at: string;
};

type Table<T extends RowBase> = {
  Row: T;
  Insert: NewRow<T>;
  Update: Patch<T>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      schools: Table<School>;
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at"> &
          Partial<Pick<Profile, "created_at" | "updated_at">>;
        Update: Patch<Profile>;
        Relationships: [];
      };
      academic_years: Table<AcademicYear>;
      terms: Table<Term>;
      classes: Table<ClassRow>;
      subjects: Table<Subject>;
      class_subjects: Table<ClassSubject>;
      students: Table<Student>;
      assessments: Table<Assessment>;
      paper_components: Table<PaperComponent>;
      score_sheets: Table<ScoreSheet>;
      scores: Table<Score>;
      report_meta: Table<ReportMeta>;
      report_verifications: Table<ReportVerification>;
      grading_scales: Table<GradingScale>;
      remark_templates: Table<RemarkTemplate>;
      announcements: Table<Announcement>;
      announcement_dismissals: {
        Row: AnnouncementDismissal;
        Insert: Omit<AnnouncementDismissal, "id" | "created_at"> &
          Partial<Pick<AnnouncementDismissal, "id" | "created_at">>;
        Update: never;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at"> & Partial<Pick<AuditLog, "id" | "created_at">>;
        Update: never; // append-only
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_super_admin: { Args: Record<string, never>; Returns: boolean };
      current_school_id: { Args: Record<string, never>; Returns: string };
      current_profile_role: { Args: Record<string, never>; Returns: string };
      current_school_is_active: { Args: Record<string, never>; Returns: boolean };
      verify_report_code: { Args: { p_code: string }; Returns: Json };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type TableName = keyof Database["public"]["Tables"];
