import { getActivePortal } from "@/lib/auth";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { QueriesWidget } from "@/components/queries-widget";
import { PortalSwitcher } from "./demo-controls";
import { SidebarNav, type NavItem } from "./sidebar-nav";

const NAV: Record<string, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: "overview" },
    { href: "/admin/teachers", label: "Teachers", icon: "teachers" },
    { href: "/admin/students", label: "Students & Fees", icon: "students" },
    { href: "/admin/classes", label: "Classes & Zoom", icon: "classes" },
    { href: "/admin/timetable", label: "Timetable", icon: "timetable" },
    { href: "/admin/permissions", label: "Roles & Permissions", icon: "permissions" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  teacher: [
    { href: "/teacher", label: "Overview", icon: "overview" },
    { href: "/teacher/attendance", label: "Attendance", icon: "attendance" },
    { href: "/teacher/assignments", label: "Assignments", icon: "assignments" },
    { href: "/teacher/results", label: "Gradebook", icon: "results" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  student: [
    { href: "/student", label: "My Dashboard", icon: "overview" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
  parent: [
    { href: "/student", label: "Dashboard", icon: "overview" },
    { href: "/announcements", label: "Announcements", icon: "announcements" },
    { href: "/queries", label: "Queries Chat", icon: "queries" },
  ],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { p } = await getActivePortal();
  const role = p.role;
  const initials = (p.full_name || "EU")
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-surface p-3 md:p-5">
      <div className="mx-auto flex max-w-[1480px] flex-col gap-5 lg:flex-row">
        <aside className="flex shrink-0 flex-col justify-between rounded-[28px] bg-gradient-to-b from-[#0B1F44] via-[#102B5C] to-[#0B1F44] p-4 text-white shadow-[0_20px_50px_rgba(11,31,68,0.28)] lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)] lg:w-64 lg:p-5 print:hidden">
          <div className="space-y-6">
            <EduVistaLogo variant="dark" compact />
            <SidebarNav items={NAV[role] ?? NAV.admin} />
          </div>

          <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-400 to-brand text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{p.full_name}</p>
                <p className="text-[11px] capitalize text-indigo-200/70">{role}</p>
              </div>
            </div>
            <PortalSwitcher currentRole={role} />
          </div>
        </aside>

        <main className="min-w-0 flex-1 animate-fade-up">{children}</main>
      </div>
      <QueriesWidget />
    </div>
  );
}
