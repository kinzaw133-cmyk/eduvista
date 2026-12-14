"use client";

import Link from "next/link";
import type { DemoRole } from "@/lib/supabase/config";
import { clearDemoSessionCookies, setDemoSessionCookies } from "@/lib/supabase/mock-browser";
import { useLanguage } from "@/components/language-provider";
import {
  BookOpenIcon,
  GraduationCapIcon,
  LogInIcon,
  LogOutIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";

const PORTAL_OPTIONS: Array<{ role: DemoRole; label: string; href: string }> = [
  { role: "admin", label: "Admin", href: "/admin" },
  { role: "teacher", label: "Teacher", href: "/teacher" },
  { role: "student", label: "Student", href: "/student" },
  { role: "parent", label: "Parent", href: "/student" },
];

function roleIcon(role: DemoRole) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (role) {
    case "admin":
      return <ShieldCheckIcon className={cls} />;
    case "teacher":
      return <UsersIcon className={cls} />;
    case "student":
      return <GraduationCapIcon className={cls} />;
    case "parent":
      return <BookOpenIcon className={cls} />;
  }
}

export function PortalSwitcher({
  currentRole,
  authMode = "hybrid",
  serverSignOut,
}: {
  currentRole: DemoRole;
  authMode?: "supabase" | "hybrid";
  serverSignOut?: () => Promise<void>;
}) {
  const { t } = useLanguage();

  function switchPortal(role: DemoRole, href: string) {
    setDemoSessionCookies(role);
    window.location.assign(href);
  }

  async function handleSignOut() {
    clearDemoSessionCookies();
    if (serverSignOut) {
      await serverSignOut();
    } else {
      window.location.assign("/login");
    }
  }

  return (
    <div className="space-y-2">
      <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-200/60">
        {t.switchPortal}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {PORTAL_OPTIONS.map((opt) => {
          const active = opt.role === currentRole;
          return (
            <button
              key={opt.role}
              type="button"
              onClick={() => switchPortal(opt.role, opt.href)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 ${
                active
                  ? "bg-gold text-navy shadow-sm"
                  : "bg-white/10 text-blue-100/90 hover:bg-white/20 hover:text-white"
              }`}
            >
              {roleIcon(opt.role)}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {authMode === "supabase" ? (
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
        >
          <LogOutIcon className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      ) : (
        <Link
          href="/login"
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-blue-100 transition hover:bg-white/20 hover:text-white"
        >
          <LogInIcon className="h-4 w-4 text-gold" />
          <span>{t.portalLogin}</span>
        </Link>
      )}
    </div>
  );
}
