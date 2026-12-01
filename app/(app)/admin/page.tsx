import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle } from "@/lib/sample-data";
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
    announcementsRes,
  ] = await Promise.all([
    s.from("teachers").select("*").order("full_name"),
    s.from("students").select("*, classes(name)").order("full_name"),
    s.from("classes").select("*, subjects(name)").order("name"),
    s.from("attendance").select("*"),
    s.from("assignments").select("*, classes(name)").order("due_date"),
    s.from("results").select("*"),
    s.from("announcements").select("id, title, body, audience, author_name, created_at").order("created_at", { ascending: false }).limit(4),
  ]);

  const sample = getSamplePortalBundle();
  const hasRealData = Boolean(teachers?.length || students?.length || classes?.length);
  const announcements = announcementsRes.error
    ? sample.announcements.slice(0, 4)
    : announcementsRes.data?.length
      ? announcementsRes.data
      : sample.announcements.slice(0, 4);

  return (
    <OverviewClient
      adminName={p.full_name ?? "Principal"}
      teachers={hasRealData ? teachers ?? [] : sample.teachers}
      students={hasRealData ? students ?? [] : sample.students}
      classes={hasRealData ? classes ?? [] : sample.classes}
      attendance={attendance?.length ? attendance : sample.attendance}
      assignments={assignments?.length ? assignments : sample.assignments}
      results={results?.length ? results : sample.results}
      announcements={announcements}
    />
  );
}
