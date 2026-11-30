import { redirect } from "next/navigation";
import { sb } from "@/lib/supabase/server";
export default async function D() {
  const s = await sb(); const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await s.from("profiles").select("role").eq("id", user.id).single();
  const home: Record<string, string> = { admin: "/admin", teacher: "/teacher/attendance", student: "/student", parent: "/student" };
  redirect(home[p?.role ?? "student"]);
}
