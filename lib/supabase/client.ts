import type { createBrowserClient } from "@supabase/ssr";
import { createMockBrowserClient } from "./mock-browser";

export const sbBrowser = () => {
  return createMockBrowserClient() as unknown as ReturnType<typeof createBrowserClient>;
};
