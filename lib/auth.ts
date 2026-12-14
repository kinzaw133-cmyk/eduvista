import { cookies } from "next/headers";
import { sb } from "./supabase/server";
import {
  DEMO_DEFAULT_NAMES,
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  normalizeDemoRole,
  type DemoRole,
} from "./supabase/config";

export interface PortalProfile {
  id: string;
  full_name: string;
  role: DemoRole;
}

/** Resolves the active portal session from cookies without requiring login. */
export async function getActivePortal(): Promise<{
  s: Awaited<ReturnType<typeof sb>>;
  p: PortalProfile;
}> {
  const cookieStore = await cookies();
  const role = normalizeDemoRole(cookieStore.get(DEMO_ROLE_COOKIE)?.value);
  const nameCookie = cookieStore.get(DEMO_NAME_COOKIE)?.value;
  let fullName = DEMO_DEFAULT_NAMES[role];
  if (nameCookie) {
    try {
      fullName = decodeURIComponent(nameCookie);
    } catch {
      fullName = nameCookie;
    }
  }

  const s = await sb();
  return {
    s,
    p: {
      id: `demo-${role}`,
      full_name: fullName,
      role,
    },
  };
}

/** Provides the portal client and a profile matching the requested portal roles. */
export async function requireRole(...roles: DemoRole[]) {
  const { s, p } = await getActivePortal();
  if (roles.length && !roles.includes(p.role)) {
    const fallbackRole = roles[0];
    return {
      s,
      p: {
        id: `demo-${fallbackRole}`,
        full_name: DEMO_DEFAULT_NAMES[fallbackRole],
        role: fallbackRole,
      },
    };
  }
  return { s, p };
}
