export const DEMO_ROLE_COOKIE = "eduvista_demo_role";
export const DEMO_NAME_COOKIE = "eduvista_demo_name";
export const DEMO_STUDENT_ID_COOKIE = "eduvista_student_id";

export type DemoRole = "admin" | "teacher" | "student" | "parent";

export const DEMO_ROLES: DemoRole[] = ["admin", "teacher", "student", "parent"];

export const DEMO_DEFAULT_NAMES: Record<DemoRole, string> = {
  admin: "Demo Principal",
  teacher: "Sarah Ahmed",
  student: "Amina Khan",
  parent: "Demo Parent",
};

/** Normalizes a cookie or input string into a valid EduVista portal role. */
export function normalizeDemoRole(value?: string | null): DemoRole {
  return DEMO_ROLES.includes(value as DemoRole) ? (value as DemoRole) : "admin";
}

/** Returns true when real Supabase URL and anon key env vars are present. */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return false;
  if (url === "your-project-url" || key === "your-anon-key") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
