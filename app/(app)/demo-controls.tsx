"use client";

import type { DemoRole } from "@/lib/supabase/config";
import { setDemoSessionCookies } from "@/lib/supabase/mock-browser";
import { BookOpenIcon, GraduationCapIcon, ShieldCheckIcon, UsersIcon } from "@/components/icons";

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

export function PortalSwitcher({ currentRole }: { currentRole: DemoRole }) {
  function switchPortal(role: DemoRole, href: string) {
    setDemoSessionCookies(role);
    window.location.assign(href);
  }

  return (
    <div className="space-y-1.5">
      <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-200/60">
        Switch Portal
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {PORTAL_OPTIONS.map((opt) => {
          const active = opt.role === currentRole;
          return (
            <button
              key={opt.role}
              type="button"
              onClick={() => switchPortal(opt.role, opt.href)}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-all duration-200 ${
                active
                  ? "bg-gold text-navy shadow-sm"
                  : "bg-white/10 text-blue-100/85 hover:bg-white/20 hover:text-white"
              }`}
            >
              {roleIcon(opt.role)}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
