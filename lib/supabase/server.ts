import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { cookies } from "next/headers";
import { DEMO_ROLE_COOKIE, isSupabaseConfigured } from "./config";
import { createMockServerClient } from "./mock-server";

export async function sb() {
  const c = await cookies();
  const hasRealSessionCookie = c
    .getAll()
    .some((ck) => ck.name.startsWith("sb-") && ck.name.includes("-auth-token"));
  const hasLocalPortalCookie = Boolean(c.get(DEMO_ROLE_COOKIE)?.value);

  if (isSupabaseConfigured() && hasRealSessionCookie && !hasLocalPortalCookie) {
    return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () => c.getAll(),
        setAll: (l: Parameters<SetAllCookies>[0]) => {
          try {
            l.forEach(({ name, value, options }) => c.set(name, value, options));
          } catch {}
        },
      },
    });
  }

  return createMockServerClient() as unknown as ReturnType<typeof createServerClient>;
}
