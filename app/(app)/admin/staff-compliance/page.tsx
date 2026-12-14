import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { ExportCsvButton } from "@/components/export-csv-button";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";
import { PrintButton } from "@/components/print-button";
import { BuildingIcon, CreditCardIcon, PrinterIcon, UserCheckIcon } from "@/components/icons";

const STAFF_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700",
  late: "bg-amber-50 text-amber-700",
  leave: "bg-blue-50 text-brand",
  absent: "bg-rose-50 text-rose-700",
};

export default async function StaffCompliancePage() {
  const { s } = await requireRole("admin");

  const [{ data: teachersRaw }, { data: staffAttRaw }, { data: payrollRaw }, { data: studentsRaw }, { data: classesRaw }, { data: stuAttRaw }] =
    await Promise.all([
      s.from("teachers").select("*").order("full_name"),
      s.from("staff_attendance").select("*").order("date", { ascending: false }),
      s.from("staff_payroll").select("*"),
      s.from("students").select("*, classes(name, level)").order("gr_number"),
      s.from("classes").select("*").order("name"),
      s.from("attendance").select("*"),
    ]);

  const teachers = teachersRaw ?? [];
  const staffAtt = staffAttRaw ?? [];
  const payroll = payrollRaw ?? [];
  const students = studentsRaw ?? [];
  const classes = classesRaw ?? [];
  const stuAtt = stuAttRaw ?? [];

  async function markStaffAttendance(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const teacherId = String(f.get("teacher_id") ?? "").trim();
    const status = String(f.get("status") ?? "present").trim();
    const today = new Date().toISOString().slice(0, 10);
    if (!teacherId) return;

    await s
      .from("staff_attendance")
      .upsert({ teacher_id: teacherId, date: today, status }, { onConflict: "teacher_id,date" });

    revalidatePath("/admin/staff-compliance");
  }

  async function paySalary(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const teacherId = String(f.get("teacher_id") ?? "").trim();
    const month = String(f.get("month") ?? "December 2026").trim();
    const baseSalary = Number(f.get("base_salary") ?? 50000);
    const allowances = Number(f.get("allowances") ?? 0);
    const deductions = Number(f.get("deductions") ?? 0);
    if (!teacherId) return;

    await s
      .from("staff_payroll")
      .upsert(
        {
          teacher_id: teacherId,
          month,
          base_salary: baseSalary,
          allowances,
          deductions,
          status: "paid",
          paid_at: new Date().toISOString(),
        },
        { onConflict: "teacher_id,month" }
      );

    revalidatePath("/admin/staff-compliance");
    revalidatePath(`/payslips/${teacherId}`);
  }

  // Latest attendance per teacher
  const staffLatest = new Map<string, string>();
  for (const row of staffAtt) {
    if (!staffLatest.has(row.teacher_id)) {
      staffLatest.set(row.teacher_id, row.status);
    }
  }

  // Payroll map per teacher
  const payrollMap = new Map<string, any>();
  for (const row of payroll) {
    payrollMap.set(row.teacher_id, row);
  }

  // Staff Attendance Pie Slices
  const staffCounts = { present: 0, late: 0, leave: 0, absent: 0 };
  for (const tch of teachers) {
    const st = (staffLatest.get(tch.id) ?? "present") as keyof typeof staffCounts;
    if (st in staffCounts) staffCounts[st] += 1;
  }
  const staffPieSlices: PieSlice[] = [
    { id: "present", label: "Present", value: staffCounts.present, color: "#10B981", displayValue: `${staffCounts.present} staff` },
    { id: "late", label: "Late", value: staffCounts.late, color: "#F59E0B", displayValue: `${staffCounts.late} staff` },
    { id: "leave", label: "On Leave", value: staffCounts.leave, color: "#2563EB", displayValue: `${staffCounts.leave} staff` },
    { id: "absent", label: "Absent", value: staffCounts.absent, color: "#F43F5E", displayValue: `${staffCounts.absent} staff` },
  ];

  // SEMIS / SEF Compliance Aggregation
  const boysTotal = students.filter((st: any) => st.gender !== "female").length;
  const girlsTotal = students.filter((st: any) => st.gender === "female").length;
  const genderPieSlices: PieSlice[] = [
    { id: "boys", label: "Boys (Male)", value: boysTotal, color: "#2563EB", displayValue: `${boysTotal} students` },
    { id: "girls", label: "Girls (Female)", value: girlsTotal, color: "#EC4899", displayValue: `${girlsTotal} students` },
  ];

  const levelBuckets = { Primary: 0, Middle: 0, Matric: 0, Inter: 0 };
  for (const st of students) {
    const clsName = String(st.classes?.name ?? "");
    if (/11|12|inter/i.test(clsName)) levelBuckets.Inter += 1;
    else if (/9|10|matric/i.test(clsName)) levelBuckets.Matric += 1;
    else if (/6|7|8/i.test(clsName)) levelBuckets.Middle += 1;
    else levelBuckets.Primary += 1;
  }
  const levelPieSlices: PieSlice[] = [
    { id: "Primary", label: "Primary (1–5)", value: levelBuckets.Primary, color: "#10B981", displayValue: `${levelBuckets.Primary}` },
    { id: "Middle", label: "Middle (6–8)", value: levelBuckets.Middle, color: "#2563EB", displayValue: `${levelBuckets.Middle}` },
    { id: "Matric", label: "Matric (9–10)", value: levelBuckets.Matric, color: "#F59E0B", displayValue: `${levelBuckets.Matric}` },
    { id: "Inter", label: "Inter (11–12)", value: levelBuckets.Inter, color: "#8B5CF6", displayValue: `${levelBuckets.Inter}` },
  ];

  const semisRows = classes.map((cls: any) => {
    const clsStudents = students.filter((st: any) => st.class_id === cls.id);
    const boys = clsStudents.filter((st: any) => st.gender !== "female").length;
    const girls = clsStudents.filter((st: any) => st.gender === "female").length;
    const stuIds = new Set(clsStudents.map((st: any) => st.id));
    const clsAtt = stuAtt.filter((a: any) => stuIds.has(a.student_id));
    const clsPres = clsAtt.filter((a: any) => a.status === "present").length;
    const attRate = clsAtt.length ? Math.round((clsPres / clsAtt.length) * 100) : 100;
    return {
      id: cls.id,
      name: cls.name,
      level: cls.level || "General",
      boys,
      girls,
      total: clsStudents.length,
      attRate,
    };
  });

  const totalPayrollNet = teachers.reduce((sum: number, t: any) => {
    const pr = payrollMap.get(t.id);
    const base = Number(pr?.base_salary ?? t.base_salary ?? 50000);
    const allow = Number(pr?.allowances ?? t.allowances ?? 0);
    const ded = Number(pr?.deductions ?? t.deductions ?? 0);
    return sum + Math.max(base + allow - ded, 0);
  }, 0);

  const paidStaffCount = teachers.filter((t: any) => payrollMap.get(t.id)?.status === "paid").length;

  const semisCsvRows = semisRows.map((r) => [
    r.name,
    r.level,
    r.boys,
    r.girls,
    r.total,
    `${r.attRate}%`,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Staff Attendance, Payroll &amp; SEMIS / SEF Compliance
          </h1>
          <p className="text-xs text-slate-500">
            Track teacher attendance, process monthly payroll &amp; salary slips, and export SEMIS / Directorate gender-wise reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename="eduvista-semis-compliance-report.csv"
            headers={["Class", "Level", "Boys", "Girls", "Total Enrolled", "Attendance Rate"]}
            rows={semisCsvRows}
          />
          <PrintButton label="Print SEMIS Summary" className="btn-secondary !text-xs" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bento-card">
          <p className="text-xs text-slate-400">Total Staff / Faculty</p>
          <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">{teachers.length}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Monthly Payroll Budget</p>
          <p className="mt-1 text-2xl font-extrabold text-navy tabular-nums">Rs. {totalPayrollNet.toLocaleString()}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Salaries Disbursed</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">
            {paidStaffCount} / {teachers.length}
          </p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">SEMIS Total Enrollment</p>
          <p className="mt-1 text-2xl font-extrabold text-brand tabular-nums">
            {students.length} ({boysTotal}B / {girlsTotal}G)
          </p>
        </div>
      </div>

      {/* Pie Charts Row */}
      <div className="grid gap-5 lg:grid-cols-3 print:hidden">
        <PieChartCard
          title="Staff Attendance Today"
          subtitle={`${teachers.length} faculty members`}
          slices={staffPieSlices}
        />
        <PieChartCard
          title="SEMIS Gender Distribution"
          subtitle="Boys vs Girls enrollment"
          slices={genderPieSlices}
        />
        <PieChartCard
          title="Enrollment by School Level"
          subtitle="Primary, Middle, Matric & Inter"
          slices={levelPieSlices}
        />
      </div>

      {/* SEMIS / SEF / Directorate Compliance Report Table */}
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <BuildingIcon className="h-4 w-4 text-brand" /> SEMIS / SEF / Directorate Class &amp; Gender Summary
          </h2>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-brand">
            Academic Session 2026–2027
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500">
              <tr>
                <th className="p-2.5">Class / Grade</th>
                <th className="p-2.5">Level</th>
                <th className="p-2.5 text-right">Boys</th>
                <th className="p-2.5 text-right">Girls</th>
                <th className="p-2.5 text-right">Total Enrolled</th>
                <th className="p-2.5 text-right">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {semisRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-2.5 font-bold text-ink">{row.name}</td>
                  <td className="p-2.5 text-slate-500">{row.level}</td>
                  <td className="p-2.5 text-right font-semibold text-brand tabular-nums">{row.boys}</td>
                  <td className="p-2.5 text-right font-semibold text-pink-600 tabular-nums">{row.girls}</td>
                  <td className="p-2.5 text-right font-extrabold text-navy tabular-nums">{row.total}</td>
                  <td className="p-2.5 text-right font-bold text-emerald-700 tabular-nums">{row.attRate}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-navy/15 bg-indigo-50/40 font-extrabold text-navy">
              <tr>
                <td colSpan={2} className="p-2.5">
                  GRAND TOTAL (ALL CLASSES)
                </td>
                <td className="p-2.5 text-right tabular-nums">{boysTotal}</td>
                <td className="p-2.5 text-right tabular-nums">{girlsTotal}</td>
                <td className="p-2.5 text-right tabular-nums">{students.length}</td>
                <td className="p-2.5 text-right text-emerald-700 tabular-nums">
                  {stuAtt.length ? Math.round((stuAtt.filter((a: any) => a.status === "present").length / stuAtt.length) * 100) : 100}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Staff Attendance & Monthly Payroll Table */}
      <div className="card space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <UserCheckIcon className="h-4 w-4 text-brand" /> Staff Daily Attendance &amp; December 2026 Payroll
          </h2>
          <span className="text-xs text-slate-400">Mark attendance &amp; generate salary slips</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 text-left uppercase text-slate-400">
              <tr>
                <th className="pb-2.5 pr-3">Faculty / Staff</th>
                <th className="pb-2.5 pr-3">Daily Attendance</th>
                <th className="pb-2.5 pr-3">Net Salary</th>
                <th className="pb-2.5">Payroll Action &amp; Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.map((tch: any) => {
                const status = staffLatest.get(tch.id) ?? "present";
                const pr = payrollMap.get(tch.id);
                const base = Number(pr?.base_salary ?? tch.base_salary ?? 50000);
                const allow = Number(pr?.allowances ?? tch.allowances ?? 0);
                const ded = Number(pr?.deductions ?? tch.deductions ?? 0);
                const net = Math.max(base + allow - ded, 0);
                const isPaid = pr?.status === "paid";

                return (
                  <tr key={tch.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 align-top">
                      <p className="text-sm font-bold text-ink">{tch.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {tch.designation || tch.department || "Faculty"} · CNIC: {tch.cnic || "—"}
                      </p>
                    </td>

                    <td className="py-3 pr-3 align-top">
                      <ActionForm
                        action={markStaffAttendance}
                        successTitle="Staff attendance updated"
                        resetOnSuccess={false}
                        className="flex flex-wrap items-center gap-1"
                      >
                        <input type="hidden" name="teacher_id" value={tch.id} />
                        {(["present", "late", "leave", "absent"] as const).map((st) => (
                          <button
                            key={st}
                            name="status"
                            value={st}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                              status === st
                                ? `${STAFF_BADGE[st]} ring-1 ring-current`
                                : "bg-slate-100 text-slate-500 hover:bg-navy hover:text-white"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </ActionForm>
                    </td>

                    <td className="py-3 pr-3 align-top">
                      <p className="text-sm font-extrabold text-navy tabular-nums">Rs. {net.toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400 tabular-nums">
                        Base {base.toLocaleString()} + {allow.toLocaleString()} − {ded.toLocaleString()}
                      </p>
                    </td>

                    <td className="py-3 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        {isPaid ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            Paid
                          </span>
                        ) : (
                          <ActionForm action={paySalary} successTitle="Salary marked paid" resetOnSuccess={false}>
                            <input type="hidden" name="teacher_id" value={tch.id} />
                            <input type="hidden" name="month" value="December 2026" />
                            <input type="hidden" name="base_salary" value={base} />
                            <input type="hidden" name="allowances" value={allow} />
                            <input type="hidden" name="deductions" value={ded} />
                            <button className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-[11px] font-semibold text-white hover:bg-brand">
                              <CreditCardIcon className="h-3 w-3" /> Pay Now
                            </button>
                          </ActionForm>
                        )}
                        <Link
                          href={`/payslips/${tch.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-blue-50"
                        >
                          <PrinterIcon className="h-3 w-3" /> Salary Slip
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
