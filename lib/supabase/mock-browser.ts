import {
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  DEMO_STUDENT_ID_COOKIE,
  type DemoRole,
} from "./config";

export const MIN_PASSWORD_LENGTH = 6;

/** Validates that a password meets the 6-character minimum without storing it. */
export function validateDemoPassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

function inferRoleFromEmail(email: string): DemoRole {
  const lower = email.toLowerCase();
  if (lower.includes("teacher")) return "teacher";
  if (lower.includes("student")) return "student";
  if (lower.includes("parent")) return "parent";
  return "admin";
}

/** Writes active portal session cookies in the browser. */
export function setDemoSessionCookies(role: DemoRole, fullName?: string, studentId?: string) {
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${DEMO_ROLE_COOKIE}=${encodeURIComponent(role)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  if (fullName?.trim()) {
    document.cookie = `${DEMO_NAME_COOKIE}=${encodeURIComponent(fullName.trim())}; path=/; max-age=${maxAge}; SameSite=Lax`;
  } else {
    document.cookie = `${DEMO_NAME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
  if (studentId?.trim()) {
    document.cookie = `${DEMO_STUDENT_ID_COOKIE}=${encodeURIComponent(studentId.trim())}; path=/; max-age=${maxAge}; SameSite=Lax`;
  } else {
    document.cookie = `${DEMO_STUDENT_ID_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

/** Clears portal session cookies in the browser. */
export function clearDemoSessionCookies() {
  document.cookie = `${DEMO_ROLE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${DEMO_NAME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${DEMO_STUDENT_ID_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

/** Lightweight browser-side Supabase auth mock used when Supabase env vars are not set. */
export function createMockBrowserClient() {
  return {
    auth: {
      async signInWithPassword({ email, password, role }: { email: string; password: string; role?: DemoRole }) {
        const passwordError = validateDemoPassword(password);
        if (passwordError) {
          return { data: { user: null, session: null }, error: { message: passwordError } };
        }
        const resolvedRole = role ?? inferRoleFromEmail(email);
        setDemoSessionCookies(resolvedRole);
        return {
          data: {
            user: { id: `demo-${resolvedRole}`, email },
            session: { access_token: "demo-token" },
          },
          error: null,
        };
      },
      async signUp({
        email,
        password,
        options,
        role,
      }: {
        email: string;
        password: string;
        options?: { data?: { full_name?: string } };
        role?: DemoRole;
      }) {
        const passwordError = validateDemoPassword(password);
        if (passwordError) {
          return { data: { user: null, session: null }, error: { message: passwordError } };
        }
        const resolvedRole = role ?? inferRoleFromEmail(email);
        setDemoSessionCookies(resolvedRole, options?.data?.full_name);
        return {
          data: {
            user: { id: `demo-${resolvedRole}`, email },
            session: { access_token: "demo-token" },
          },
          error: null,
        };
      },
    },
  };
}
