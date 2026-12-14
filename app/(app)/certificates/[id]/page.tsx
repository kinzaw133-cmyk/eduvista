import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { CertificateClient } from "./certificate-client";

export default async function CertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const { s, p } = await requireRole();
  const { id } = await params;
  const { type } = await searchParams;
  const certType = type === "bonafide" || type === "character" ? type : "slc";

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
    <CertificateClient
      initialType={certType}
      backHref={p.role === "admin" ? "/admin/students" : "/student"}
      student={{
        id: student.id,
        gr_number: student.gr_number || `GR-${student.id}`,
        roll_number: student.roll_number || "—",
        full_name: student.full_name,
        father_name: student.father_name || "Parent / Guardian",
        gender: student.gender || "male",
        b_form: student.b_form || "On Campus Record",
        father_cnic: student.father_cnic || "On Campus Record",
        date_of_birth: student.date_of_birth || "On Campus Record",
        admission_date: student.admission_date || "2024-04-01",
        class_name: student.classes?.name || "Unassigned",
        fee_paid: Number(student.fee_paid ?? 0),
        fee_total: Number(student.fee_total ?? 0),
      }}
    />
  );
}
