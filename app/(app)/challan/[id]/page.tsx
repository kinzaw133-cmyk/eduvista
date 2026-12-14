import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { ChallanClient } from "./challan-client";

export default async function ChallanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { s, p } = await requireRole();
  const { id } = await params;

  const { data: liveStudent } = await s
    .from("students")
    .select("*, classes(name)")
    .eq("id", id)
    .maybeSingle();

  const sample = getSamplePortalBundle();
  const student = liveStudent ?? sample.students.find((row) => row.id === id);

  if (!student) {
    notFound();
  }

  return (
    <ChallanClient
      backHref={p.role === "admin" ? "/admin/students" : "/student"}
      student={{
        id: student.id,
        gr_number: student.gr_number || `GR-${student.id}`,
        roll_number: student.roll_number || "—",
        full_name: student.full_name,
        father_name: student.father_name || "Parent / Guardian",
        class_name: student.classes?.name || "Unassigned",
        fee_total: Number(student.fee_total ?? 0),
        fee_paid: Number(student.fee_paid ?? 0),
      }}
    />
  );
}
