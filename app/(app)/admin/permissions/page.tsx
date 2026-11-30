import { requireRole } from "@/lib/auth";
import { PermissionsClient } from "./permissions-client";

export default async function PermissionsPage() {
  const { s } = await requireRole("admin");
  const [{ data: teachers }, { data: students }] = await Promise.all([
    s.from("teachers").select("id"),
    s.from("students").select("id"),
  ]);

  return (
    <PermissionsClient
      teacherCount={teachers?.length ?? 0}
      studentCount={students?.length ?? 0}
    />
  );
}
