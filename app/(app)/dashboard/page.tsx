import { redirect } from "next/navigation";
import { getActivePortal } from "@/lib/auth";

export default async function DashboardRedirect() {
  const { p } = await getActivePortal();
  const home: Record<string, string> = {
    admin: "/admin",
    teacher: "/teacher",
    student: "/student",
    parent: "/student",
  };
  redirect(home[p.role] ?? "/admin");
}
