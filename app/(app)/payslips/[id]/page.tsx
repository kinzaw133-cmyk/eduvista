import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { PrintButton } from "@/components/print-button";
import { getSamplePortalBundle } from "@/lib/sample-data";

export default async function SalarySlipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { s } = await requireRole("admin");
  const { id } = await params;

  const [{ data: tchLive }, { data: payrollLive }] = await Promise.all([
    s.from("teachers").select("*").eq("id", id).maybeSingle(),
    s.from("staff_payroll").select("*").eq("teacher_id", id).maybeSingle(),
  ]);

  const sample = getSamplePortalBundle();
  const teacher: any = tchLive ?? sample.teachers.find((t) => t.id === id);
  if (!teacher) notFound();

  const payroll: any = payrollLive ?? sample.staffPayroll.find((p) => p.teacher_id === id);
  const month = payroll?.month ?? "December 2026";
  const base = Number(payroll?.base_salary ?? teacher.base_salary ?? 50000);
  const allowances = Number(payroll?.allowances ?? teacher.allowances ?? 0);
  const deductions = Number(payroll?.deductions ?? teacher.deductions ?? 0);
  const gross = base + allowances;
  const net = Math.max(gross - deductions, 0);
  const status = payroll?.status ?? "pending";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/admin/staff-compliance" className="btn-secondary !text-xs">
          &larr; Back to Staff &amp; Payroll
        </Link>
        <PrintButton label="Print Salary Slip" className="btn !text-xs" />
      </div>

      <div className="card space-y-6 p-8 print:border print:border-slate-300">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <EduVistaLogo />
            <p className="mt-2 text-xs text-slate-500">Monthly Staff Payslip &amp; Payroll Voucher</p>
          </div>
          <div className="text-right">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase ${
                status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {status === "paid" ? "Paid" : "Pending"}
            </span>
            <p className="mt-2 text-xs font-bold text-navy">Pay Period: {month}</p>
            <p className="text-xs text-slate-400">Slip ID: EV-PAY-{teacher.id.toUpperCase()}</p>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
          <div>
            <span className="text-slate-400">Employee Name</span>
            <p className="mt-0.5 text-sm font-bold text-ink">{teacher.full_name}</p>
          </div>
          <div>
            <span className="text-slate-400">Designation / Dept</span>
            <p className="mt-0.5 font-bold text-ink">
              {teacher.designation || "Faculty"} ({teacher.department || "General"})
            </p>
          </div>
          <div>
            <span className="text-slate-400">CNIC / Contact</span>
            <p className="mt-0.5 font-semibold text-slate-700">
              {teacher.cnic || "On Record"} · {teacher.phone || "—"}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
            <p className="font-bold uppercase text-navy">Earnings</p>
            <div className="flex justify-between">
              <span className="text-slate-600">Basic Salary</span>
              <span className="font-semibold tabular-nums">Rs. {base.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Conveyance &amp; Academic Allowance</span>
              <span className="font-semibold tabular-nums">Rs. {allowances.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-ink">
              <span>Gross Earnings</span>
              <span className="tabular-nums">Rs. {gross.toLocaleString()}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
            <p className="font-bold uppercase text-rose-700">Deductions &amp; Net Pay</p>
            <div className="flex justify-between">
              <span className="text-slate-600">Tax / Leave Deduction</span>
              <span className="font-semibold text-rose-600 tabular-nums">- Rs. {deductions.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-emerald-700">
              <span>Net Salary Payable</span>
              <span className="tabular-nums">Rs. {net.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-8 text-xs text-slate-500">
          <span>Accounts Officer Signature</span>
          <span>Principal Approval &amp; Stamp</span>
        </div>
      </div>
    </div>
  );
}
