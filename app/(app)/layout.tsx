import { sb } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { redirect } from "next/navigation";
import { SparklesIcon } from "@/components/icons";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { QueriesWidget } from "@/components/queries-widget";
import { SignOutButton } from "./demo-controls";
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
  const s = await sb();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await s.from("profiles").select("*").eq("id", user.id).single();

  async function out() {
    "use server";
    const c = await sb();
    await c.auth.signOut();
    redirect("/login");
  }

  const demoMode = !isSupabaseConfigured();
  const role = p?.role ?? "student";
  const initials = (p?.full_name ?? "EU")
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
            <div className="space-y-2">
              <EduVistaLogo variant="dark" compact />
              {demoMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-gold ring-1 ring-white/15">
                  <SparklesIcon className="h-3 w-3" /> Preview mode
                </span>
              )}
            </div>

            <SidebarNav items={NAV[role] ?? NAV.student} />
          </div>

          <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-400 to-brand text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{p?.full_name}</p>
                <p className="text-[11px] capitalize text-indigo-200/70">{role}</p>
              </div>
            </div>
            <SignOutButton demoMode={demoMode} serverSignOut={demoMode ? undefined : out} />
          </div>
        </aside>

        <main className="min-w-0 flex-1 animate-fade-up">{children}</main>
      </div>
      <QueriesWidget />
    </div>
  );
}
