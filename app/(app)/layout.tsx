import { redirect } from "next/navigation";
import { getActivePortal } from "@/lib/auth";
import { sb } from "@/lib/supabase/server";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { LanguageSwitcher } from "@/components/language-provider";
import { QueriesWidget } from "@/components/queries-widget";
import { PortalSwitcher } from "./demo-controls";
import { SidebarNav, type NavItem } from "./sidebar-nav";

const NAV: Record<string, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: "overview" },
    { href: "/admin/teachers", label: "Teachers", icon: "teachers" },
    { href: "/admin/students", label: "Students, GR & Fees", icon: "students" },
    { href: "/admin/classes", label: "Classes & Subjects", icon: "classes" },
    { href: "/admin/timetable", label: "Timetable", icon: "timetable" },
    { href: "/teacher/schedule", label: "Teacher Daily Schedule", icon: "timetable" },
    { href: "/exams", label: "Exams & Student Results", icon: "results" },
    { href: "/bise", label: "Sindh BISE Exams", icon: "bise" },
    { href: "/admin/staff-compliance", label: "Staff, Payroll & SEMIS", icon: "staff" },
    { href: "/alerts", label: "WhatsApp / SMS Alerts", icon: "alerts" },
    { href: "/admin/permissions", label: "Roles & Permissions", icon: "permissions" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  teacher: [
    { href: "/teacher", label: "Overview", icon: "overview" },
    { href: "/teacher/schedule", label: "Teacher Daily Schedule", icon: "timetable" },
    { href: "/teacher/attendance", label: "Attendance (PWA)", icon: "attendance" },
    { href: "/teacher/assignments", label: "Assignments", icon: "assignments" },
    { href: "/exams", label: "Exams & Student Results", icon: "results" },
    { href: "/teacher/results", label: "Gradebook & Practicals", icon: "results" },
    { href: "/bise", label: "Sindh BISE Exams", icon: "bise" },
    { href: "/alerts", label: "WhatsApp / SMS Alerts", icon: "alerts" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  student: [
    { href: "/student", label: "My Dashboard", icon: "overview" },
    { href: "/exams", label: "Exams & Student Results", icon: "results" },
    { href: "/bise", label: "BISE Admit / Marks", icon: "bise" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  parent: [
    { href: "/student", label: "Dashboard", icon: "overview" },
    { href: "/exams", label: "Exams & Student Results", icon: "results" },
    { href: "/bise", label: "BISE Admit / Marks", icon: "bise" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { p, authMode } = await getActivePortal();
  const role = p.role;

  async function out() {
    "use server";
    const c = await sb();
    await c.auth.signOut();
    redirect("/login");
  }

  const initials = (p.full_name || "EU")
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-surface p-3 md:p-5">
      <div className="mx-auto flex max-w-[1520px] flex-col gap-5 lg:flex-row">
        <aside className="flex shrink-0 flex-col justify-between rounded-[28px] bg-gradient-to-b from-[#0B1F44] via-[#102B5C] to-[#0B1F44] p-4 text-white shadow-[0_20px_50px_rgba(11,31,68,0.28)] lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:w-68 lg:overflow-y-auto lg:p-5 print:hidden">
          <div className="space-y-4">
            <EduVistaLogo variant="dark" compact />
            <div className="flex items-center justify-between gap-2">
              <LanguageSwitcher variant="dark" />
            </div>
            <SidebarNav items={NAV[role] ?? NAV.admin} />
          </div>

          <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-400 to-brand text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{p.full_name}</p>
                <p className="text-[11px] capitalize text-indigo-200/70">{role}</p>
              </div>
            </div>
            <PortalSwitcher
              currentRole={role}
              authMode={authMode}
              serverSignOut={authMode === "supabase" ? out : undefined}
            />
          </div>
        </aside>

        <main className="min-w-0 flex-1 animate-fade-up">{children}</main>
      </div>
      <QueriesWidget />
    </div>
  );
}
