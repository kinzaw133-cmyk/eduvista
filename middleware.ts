import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_ROLE_COOKIE, isSupabaseConfigured } from "./lib/supabase/config";

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });

  const hasRealSessionCookie = req.cookies
    .getAll()
    .some((ck) => ck.name.startsWith("sb-") && ck.name.includes("-auth-token"));
  const hasLocalPortalCookie = Boolean(req.cookies.get(DEMO_ROLE_COOKIE)?.value);

  if (isSupabaseConfigured() && hasRealSessionCookie && !hasLocalPortalCookie) {
    try {
      const s = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll: () => req.cookies.getAll(),
            setAll: (l: Parameters<SetAllCookies>[0]) => {
              l.forEach(({ name, value }) => req.cookies.set(name, value));
              res = NextResponse.next({ request: req });
              l.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
            },
          },
        }
      );
      await s.auth.getUser();
    } catch {
      // Never block open portal access if Supabase is unreachable
    }
  }

  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = { matcher: ["/((?!_next|favicon.ico|icon.svg|manifest.json|sw.js).*)"] };
