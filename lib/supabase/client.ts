import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured } from "./config";
import { createMockBrowserClient } from "./mock-browser";

export const sbBrowser = () => {
  if (!isSupabaseConfigured()) {
    return createMockBrowserClient() as unknown as ReturnType<typeof createBrowserClient>;
  }
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
};
