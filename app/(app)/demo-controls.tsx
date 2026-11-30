"use client";

import { LogOutIcon } from "@/components/icons";
import { clearDemoSessionCookies } from "@/lib/supabase/mock-browser";
import { confirmPopup } from "@/lib/swal";

export function SignOutButton({
  demoMode,
  serverSignOut,
}: {
  demoMode: boolean;
  serverSignOut?: () => Promise<void>;
}) {
  async function handleSignOut() {
    const confirmed = await confirmPopup({
      title: "Sign out of EduVista?",
      text: "You will be returned to the login page.",
      confirmText: "Yes, sign out",
      danger: true,
    });
    if (!confirmed) return;

    if (demoMode) {
      clearDemoSessionCookies();
      window.location.replace("/login");
      return;
    }

    if (serverSignOut) {
      await serverSignOut();
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white/90 transition-all duration-200 hover:bg-rose-500/20 hover:text-rose-200"
    >
      <LogOutIcon className="h-4 w-4" />
      <span>Sign out</span>
    </button>
  );
}
