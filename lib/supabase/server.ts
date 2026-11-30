import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./config";
import { createMockServerClient } from "./mock-server";

export async function sb() {
  if (!isSupabaseConfigured()) {
    return createMockServerClient() as unknown as ReturnType<typeof createServerClient>;
  }
  const c = await cookies();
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
