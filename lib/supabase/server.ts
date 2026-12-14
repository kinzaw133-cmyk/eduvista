import type { createServerClient } from "@supabase/ssr";
import { createMockServerClient } from "./mock-server";

export async function sb() {
  return createMockServerClient() as unknown as ReturnType<typeof createServerClient>;
}
