import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_ROLE_COOKIE, isSupabaseConfigured } from "./lib/supabase/config";

export async function middleware(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    const hasDemoSession = Boolean(req.cookies.get(DEMO_ROLE_COOKIE)?.value);
    if (!hasDemoSession && req.nextUrl.pathname !== "/login") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    const demoRes = NextResponse.next({ request: req });
    if (req.nextUrl.pathname !== "/login") {
      demoRes.headers.set("Cache-Control", "no-store");
    }
    return demoRes;
  }
  let res = NextResponse.next({ request: req });
  const s = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (l: Parameters<SetAllCookies>[0]) => {
        l.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        l.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await s.auth.getUser();
  if (!user && req.nextUrl.pathname !== "/login") return NextResponse.redirect(new URL("/login", req.url));
  return res;
}
export const config = { matcher: ["/((?!_next|favicon.ico|icon.svg).*)"] };
