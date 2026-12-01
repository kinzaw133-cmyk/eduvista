"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AwardIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";

export interface NavItem {
  href: string;
  label: string;
  icon:
    | "overview"
    | "teachers"
    | "students"
    | "classes"
    | "timetable"
    | "permissions"
    | "attendance"
    | "assignments"
    | "results"
    | "announcements"
    | "queries";
}

function renderIcon(icon: NavItem["icon"]) {
  const cls = "h-4 w-4 shrink-0";
  switch (icon) {
    case "overview":
      return <LayoutDashboardIcon className={cls} />;
    case "teachers":
      return <UsersIcon className={cls} />;
    case "students":
      return <GraduationCapIcon className={cls} />;
    case "classes":
      return <BookOpenIcon className={cls} />;
    case "timetable":
      return <ClockIcon className={cls} />;
    case "permissions":
      return <ShieldCheckIcon className={cls} />;
    case "attendance":
      return <CalendarCheckIcon className={cls} />;
    case "assignments":
      return <ClipboardListIcon className={cls} />;
    case "results":
      return <AwardIcon className={cls} />;
    case "announcements":
      return <MegaphoneIcon className={cls} />;
    case "queries":
      return <MessageSquareIcon className={cls} />;
  }
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:space-y-1 lg:overflow-visible">
      {items.map((item) => {
        const active =
          item.href === "/admin" || item.href === "/teacher"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`group flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
              active
                ? "bg-brand/30 text-white ring-1 ring-blue-400/40 shadow-[0_0_24px_rgba(37,99,235,0.35)]"
                : "text-blue-100/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span
              className={`grid h-7 w-7 place-items-center rounded-xl transition-all duration-200 ${
                active ? "bg-brand text-white shadow-sm" : "bg-white/5 text-blue-200/80 group-hover:bg-white/10"
              }`}
            >
              {renderIcon(item.icon)}
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
