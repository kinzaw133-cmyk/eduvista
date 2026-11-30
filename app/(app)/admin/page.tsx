import { requireRole } from "@/lib/auth";
import { OverviewClient } from "./overview-client";

export default async function AdminOverviewPage() {
  const { s, p } = await requireRole("admin");

  const [
    { data: teachers },
    { data: students },
    { data: classes },
    { data: attendance },
    { data: assignments },
    { data: results },
  ] = await Promise.all([
    s.from("teachers").select("*").order("full_name"),
    s.from("students").select("*, classes(name)").order("full_name"),
    s.from("classes").select("*, subjects(name)").order("name"),
    s.from("attendance").select("*"),
    s.from("assignments").select("*, classes(name)").order("due_date"),
    s.from("results").select("*"),
  ]);

  return (
    <OverviewClient
      adminName={p.full_name ?? "Principal"}
      teachers={teachers ?? []}
      students={students ?? []}
      classes={classes ?? []}
      attendance={attendance ?? []}
      assignments={assignments ?? []}
      results={results ?? []}
    />
  );
}
