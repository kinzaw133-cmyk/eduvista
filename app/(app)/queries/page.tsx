import { requireRole } from "@/lib/auth";
import { listQueriesForUser } from "@/lib/queries-store";
import { QueriesClient } from "./queries-client";

export default async function QueriesPage() {
  const { s, p } = await requireRole();
  const threads = await listQueriesForUser(s, p.id, p.role);

  return (
    <QueriesClient
      initialThreads={threads}
      currentUser={{
        id: p.id,
        name: p.full_name ?? "EduVista User",
        role: p.role,
      }}
    />
  );
}
