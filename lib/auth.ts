import { cookies } from "next/headers";
import { sb } from "./supabase/server";
import { createMockServerClient } from "./supabase/mock-server";
import {
  DEMO_DEFAULT_NAMES,
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  DEMO_STUDENT_ID_COOKIE,
  isSupabaseConfigured,
  normalizeDemoRole,
  type DemoRole,
} from "./supabase/config";

export interface PortalProfile {
  id: string;
  full_name: string;
  role: DemoRole;
  studentId?: string;
}

/**
 * Resolves the active portal session in hybrid mode:
 * - Uses Supabase Auth + RLS profile when a real Supabase session cookie is active and reachable.
 * - Otherwise seamlessly uses cookie-selected portal / GR+PIN access (defaulting to admin).
 */
export async function getActivePortal(): Promise<{
  s: Awaited<ReturnType<typeof sb>>;
  p: PortalProfile;
  authMode: "supabase" | "hybrid";
}> {
  const cookieStore = await cookies();
  const hasRealSessionCookie = cookieStore
    .getAll()
    .some((ck) => ck.name.startsWith("sb-") && ck.name.includes("-auth-token"));
  const hasLocalPortalCookie = Boolean(cookieStore.get(DEMO_ROLE_COOKIE)?.value);

  if (isSupabaseConfigured() && hasRealSessionCookie && !hasLocalPortalCookie) {
    try {
      const s = await sb();
      const {
        data: { user },
      } = await s.auth.getUser();
      if (user) {
        const { data: profile } = await s
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", user.id)
          .maybeSingle();
        if (profile) {
          return {
            s,
            p: {
              id: profile.id,
              full_name: profile.full_name || user.email || "EduVista User",
              role: normalizeDemoRole(profile.role),
            },
            authMode: "supabase",
          };
        }
      }
    } catch {
      // Fall back gracefully to built-in store if Supabase is unreachable
    }
  }

  const role = normalizeDemoRole(cookieStore.get(DEMO_ROLE_COOKIE)?.value);
  const nameCookie = cookieStore.get(DEMO_NAME_COOKIE)?.value;
  const studentId = cookieStore.get(DEMO_STUDENT_ID_COOKIE)?.value;
  let fullName = DEMO_DEFAULT_NAMES[role];
  if (nameCookie) {
    try {
      fullName = decodeURIComponent(nameCookie);
    } catch {
      fullName = nameCookie;
    }
  }

  const mockClient = (await createMockServerClient()) as unknown as Awaited<ReturnType<typeof sb>>;
  return {
    s: mockClient,
    p: {
      id: `demo-${role}`,
      full_name: fullName,
      role,
      studentId: studentId || undefined,
    },
    authMode: "hybrid",
  };
}

/** Provides the active portal client and a profile matching the requested portal roles. */
export async function requireRole(...roles: DemoRole[]) {
  const { s, p, authMode } = await getActivePortal();
  if (roles.length && !roles.includes(p.role)) {
    const fallbackRole = roles[0];
    return {
      s,
      p: {
        id: `demo-${fallbackRole}`,
        full_name: DEMO_DEFAULT_NAMES[fallbackRole],
        role: fallbackRole,
        studentId: p.studentId,
      },
      authMode,
    };
  }
  return { s, p, authMode };
}
