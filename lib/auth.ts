import { redirect } from "next/navigation";
import { sb } from "./supabase/server";
export async function requireRole(...roles: string[]) {
  const s = await sb(); const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await s.from("profiles").select("*").eq("id", user.id).single();
  if (!p || (roles.length && !roles.includes(p.role))) redirect("/dashboard");
  return { s, p };
}
