import { requireRole } from "@/lib/auth";
import { DEFAULT_ROLE_GRANTS, SAMPLE_AUDIT_LOGS } from "@/lib/sample-data";
import { PermissionsClient, type AuditEntry, type RoleKey } from "./permissions-client";

export default async function PermissionsPage() {
  const { s } = await requireRole("admin");
  const [{ data: teachers }, { data: students }, permRes, auditRes] = await Promise.all([
    s.from("teachers").select("id"),
    s.from("students").select("id"),
    s.from("role_permissions").select("role, grants"),
    s
      .from("permission_audit_logs")
      .select("id, actor, detail, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const initialGrants: Record<RoleKey, Record<string, boolean>> = {
    admin: { ...DEFAULT_ROLE_GRANTS.admin },
    teacher: { ...DEFAULT_ROLE_GRANTS.teacher },
    student: { ...DEFAULT_ROLE_GRANTS.student },
    parent: { ...DEFAULT_ROLE_GRANTS.parent },
  };

  if (!permRes.error && Array.isArray(permRes.data)) {
    for (const row of permRes.data) {
      const roleKey = row.role as RoleKey;
      if (roleKey in initialGrants && row.grants && typeof row.grants === "object") {
        initialGrants[roleKey] = {
          ...initialGrants[roleKey],
          ...(row.grants as Record<string, boolean>),
        };
      }
    }
  }

  const rawLogs =
    !auditRes.error && auditRes.data?.length
      ? auditRes.data
      : SAMPLE_AUDIT_LOGS;

  const initialAuditLogs: AuditEntry[] = rawLogs.map((row: any) => ({
    id: String(row.id),
    actor: String(row.actor ?? "Admin"),
    detail: String(row.detail ?? ""),
    time: row.created_at
      ? new Date(row.created_at).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "Recent",
  }));

  return (
    <PermissionsClient
      teacherCount={teachers?.length ?? 0}
      studentCount={students?.length ?? 0}
      initialGrants={initialGrants}
      initialAuditLogs={initialAuditLogs}
      persistenceReady={!permRes.error}
    />
  );
}
