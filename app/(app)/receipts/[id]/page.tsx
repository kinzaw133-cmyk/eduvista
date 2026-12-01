import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { PrintButton } from "@/components/print-button";
import { getSamplePortalBundle } from "@/lib/sample-data";

export default async function StudentFeeReceiptPage({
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
  const sampleStudent = sample.students.find((row) => row.id === id);

  let student = liveStudent;
  let isSamplePreview = false;

  if (!student && sampleStudent) {
    const canViewSample =
      p.role === "admin" ||
      (p.role === "student" && sampleStudent.id === "stu-1") ||
      (p.role === "parent" && sampleStudent.id === "stu-2");
    if (canViewSample) {
      student = sampleStudent;
      isSamplePreview = true;
    }
  }

  if (!student) {
    notFound();
  }

  const allowed =
    p.role === "admin" ||
    student.profile_id === p.id ||
    student.parent_profile_id === p.id ||
    isSamplePreview;

  if (!allowed) {
    return (
      <div className="card space-y-3 text-center">
        <h1 className="text-lg font-bold text-ink">Access Restricted</h1>
        <p className="text-sm text-slate-500">You can only view fee receipts linked to your student or parent account.</p>
        <Link href="/dashboard" className="btn mx-auto">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const payRes = isSamplePreview
    ? { data: sample.feePayments.filter((fp) => fp.student_id === student.id), error: null }
    : await s.from("fee_payments").select("*").eq("student_id", student.id).order("paid_at", { ascending: false });

  const payments = !payRes.error && payRes.data?.length
    ? payRes.data
    : Number(student.fee_paid) > 0
      ? [
          {
            id: "summary-payment",
            receipt_no: `EV-${new Date().getFullYear()}-${student.id.slice(0, 4).toUpperCase()}`,
            amount: Number(student.fee_paid),
            note: "Recorded Tuition Fee Balance",
            paid_at: student.created_at ?? new Date().toISOString(),
          },
        ]
      : [];

  const totalFee = Number(student.fee_total ?? 0);
  const paidFee = Number(student.fee_paid ?? 0);
  const remaining = Math.max(totalFee - paidFee, 0);
  const cleared = remaining === 0 && totalFee > 0;
  const backHref = p.role === "admin" ? "/admin/students" : "/student";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={backHref} className="btn-secondary text-xs">
          &larr; Back to {p.role === "admin" ? "Students & Fees" : "Dashboard"}
        </Link>
        <PrintButton label="Print Official Receipt" className="btn text-xs" />
      </div>

      <div className="card space-y-6 p-8 print:border print:border-slate-300">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <EduVistaLogo />
            <p className="mt-2 text-xs text-slate-500">Official Tuition & Campus Fee Payment Voucher</p>
          </div>

          <div className="text-right">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase ${
                cleared ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {cleared ? "Paid in Full" : "Installment / Partial"}
            </span>
            <p className="mt-2 text-xs text-slate-400">Issued: {new Date().toLocaleDateString("en-US", { dateStyle: "medium" })}</p>
            <p className="text-xs font-semibold text-navy">
              Latest Voucher: {payments[0]?.receipt_no ?? `EV-${new Date().getFullYear()}-0001`}
            </p>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl bg-slate-50/90 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Student Name</p>
            <p className="mt-0.5 text-sm font-bold text-ink">{student.full_name}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Classroom</p>
            <p className="mt-0.5 text-sm font-bold text-ink">{student.classes?.name ?? "Unassigned"}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Guardian Contact</p>
            <p className="mt-0.5 truncate text-sm font-medium text-slate-600">{student.parent_email || "On Campus Record"}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">Total Term Fee</p>
            <p className="mt-1 text-xl font-extrabold text-ink tabular-nums">Rs. {totalFee.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <p className="text-xs text-emerald-700">Total Paid</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular-nums">Rs. {paidFee.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
            <p className="text-xs text-amber-700">Balance Due</p>
            <p className="mt-1 text-xl font-extrabold text-amber-700 tabular-nums">Rs. {remaining.toLocaleString()}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-ink">Installment Payment Ledger</h2>
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="pb-2.5 font-semibold">Receipt #</th>
                <th className="pb-2.5 font-semibold">Date</th>
                <th className="pb-2.5 font-semibold">Description</th>
                <th className="pb-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((pay) => (
                <tr key={pay.id}>
                  <td className="py-2.5 font-semibold text-navy">{pay.receipt_no}</td>
                  <td className="py-2.5 text-xs text-slate-500">
                    {pay.paid_at ? new Date(pay.paid_at).toLocaleDateString("en-US", { dateStyle: "medium" }) : "—"}
                  </td>
                  <td className="py-2.5 text-slate-600">{pay.note || "Tuition Payment"}</td>
                  <td className="py-2.5 text-right font-bold text-ink tabular-nums">
                    Rs. {Number(pay.amount).toLocaleString()}
                  </td>
                </tr>
              ))}
              {!payments.length && (
                <tr>
                  <td colSpan={4} className="py-5 text-center text-xs text-slate-400">
                    No fee payments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>Verified by EduVista School Finance Portal</span>
          <span>Computer-generated receipt · Valid without physical stamp</span>
        </div>
      </div>
    </div>
  );
}
