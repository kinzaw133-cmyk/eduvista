export type TeacherTrack = "overall" | "specialized";

export interface TeacherLike {
  id: string;
  profile_id?: string | null;
  full_name?: string | null;
  department?: string | null;
  designation?: string | null;
  teacher_type?: string | null;
  specialization?: string | null;
  cnic?: string | null;
  phone?: string | null;
  base_salary?: number | null;
  allowances?: number | null;
  deductions?: number | null;
}

/**
 * Classifies a faculty record into Overall (homeroom/general subjects) or Specialized
 * while gracefully falling back for older DB rows missing teacher_type.
 */
export function getTeacherTrack(teacher?: Partial<TeacherLike> | null): TeacherTrack {
  if (!teacher) return "overall";
  if (teacher.teacher_type === "specialized") return "specialized";
  if (teacher.teacher_type === "overall") return "overall";

  const haystack = `${teacher.designation ?? ""} ${teacher.department ?? ""} ${teacher.specialization ?? ""}`.toLowerCase();
  if (/(overall|homeroom|general subjects|primary wing|middle wing)/.test(haystack)) {
    return "overall";
  }
  if (/(specialist|physics|chemistry|biology|computer|it & coding|higher math|calculus|english specialist|pti|sports|lab)/.test(haystack)) {
    return "specialized";
  }
  return "overall";
}

export function getTeacherTrackLabel(track: TeacherTrack): string {
  return track === "specialized" ? "Specialized Faculty" : "Overall / Class Teacher";
}
