import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { PrintButton } from "@/components/print-button";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { computeBiseGrade, SINDH_BOARDS } from "@/lib/sindh-bise";

export default async function BiseMarksheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { s } = await requireRole();
  const { id } = await params;

  const [{ data: liveStudent }, { data: liveResults }] = await Promise.all([
    s.from("students").select("*, classes(name, bise_board, bise_group)").eq("id", id).maybeSingle(),
    s.from("results").select("*").eq("student_id", id).order("subject"),
  ]);

  const sample = getSamplePortalBundle();
  const student: any = liveStudent ?? sample.students.find((row) => row.id === id);
  if (!student) notFound();

  const results = liveResults?.length
    ? liveResults
    : sample.results.filter((r) => r.student_id === student.id);

  const boardId = student.bise_board || student.classes?.bise_board || "Karachi";
  const boardMeta = SINDH_BOARDS.find((b) => b.id === boardId) ?? SINDH_BOARDS[0];
  const group = student.bise_group || student.classes?.bise_group || "Science (Biology)";
  const seatNo = student.bise_seat_no || `EV-${(student.gr_number || "9001").replace(/\D/g, "")}`;

  const grandObtained = results.reduce((sum: number, r: any) => sum + Number(r.marks ?? 0), 0);
  const grandTotal = results.reduce((sum: number, r: any) => sum + Number(r.total ?? 0), 0);
  const pct = grandTotal > 0 ? Math.round((grandObtained / grandTotal) * 100) : 0;
  const grade = computeBiseGrade(pct);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/bise" className="btn-secondary !text-xs">
          &larr; Back to Sindh BISE
        </Link>
        <PrintButton label="Print Consolidated Marksheet" className="btn !text-xs" />
      </div>

      <div className="card space-y-6 border-4 border-double border-navy/25 p-8 print:border-navy">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-navy/20 pb-4">
          <EduVistaLogo />
          <div className="text-right">
            <p className="text-xs font-extrabold uppercase tracking-wider text-navy">{boardMeta.fullName}</p>
            <p className="mt-1 inline-block rounded-full bg-navy px-3 py-1 text-xs font-bold text-gold">
              STATEMENT OF MARKS · BISE FORMAT
            </p>
            <p className="mt-1 text-xs font-semibold text-brand">Seat No: {seatNo}</p>
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
          <div>
            <span className="text-slate-400">Student Name</span>
            <p className="font-bold text-ink">{student.full_name}</p>
          </div>
          <div>
            <span className="text-slate-400">Father Name</span>
            <p className="font-bold text-ink">{student.father_name || "Guardian"}</p>
          </div>
          <div>
            <span className="text-slate-400">GR Number</span>
            <p className="font-bold text-navy">{student.gr_number || "—"}</p>
          </div>
          <div>
            <span className="text-slate-400">Class</span>
            <p className="font-bold text-ink">{student.classes?.name || "Matric"}</p>
          </div>
          <div>
            <span className="text-slate-400">Group</span>
            <p className="font-bold text-brand">{group}</p>
          </div>
          <div>
            <span className="text-slate-400">Overall Grade</span>
            <p className="font-extrabold text-emerald-700">
              {grade.grade} ({pct}% · {grade.remarks})
            </p>
          </div>
        </div>

        <table className="w-full text-xs">
          <thead className="border-b-2 border-slate-200 bg-slate-50 text-left uppercase text-slate-500">
            <tr>
              <th className="p-2.5">Subject</th>
              <th className="p-2.5 text-right">Theory</th>
              <th className="p-2.5 text-right">Practical</th>
              <th className="p-2.5 text-right">Max Marks</th>
              <th className="p-2.5 text-right">Obtained</th>
              <th className="p-2.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.map((r: any) => {
              const theoryTot = Number(r.theory_total ?? r.total ?? 100);
              const theoryMk = Number(r.theory_marks ?? r.marks ?? 0);
              const pracTot = Number(r.practical_total ?? 0);
              const pracMk = Number(r.practical_marks ?? 0);
              const total = Number(r.total ?? 100);
              const marks = Number(r.marks ?? 0);
              const subPct = total > 0 ? Math.round((marks / total) * 100) : 0;
              const passed = subPct >= 33;

              return (
                <tr key={r.id}>
                  <td className="p-2.5 font-bold text-ink">{r.subject}</td>
                  <td className="p-2.5 text-right tabular-nums">
                    {theoryMk} / {theoryTot}
                  </td>
                  <td className="p-2.5 text-right tabular-nums">
                    {pracTot > 0 ? `${pracMk} / ${pracTot}` : "—"}
                  </td>
                  <td className="p-2.5 text-right font-semibold tabular-nums">{total}</td>
                  <td className="p-2.5 text-right font-extrabold text-navy tabular-nums">{marks}</td>
                  <td className="p-2.5 text-right">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {passed ? "PASS" : "FAIL"}
                    </span>
                  </td>
                </tr>
              );
            })}
            {!results.length && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No marks entered for this candidate yet.
                </td>
              </tr>
            )}
          </tbody>
          {results.length > 0 && (
            <tfoot className="border-t-2 border-navy/20 bg-indigo-50/50 font-extrabold text-navy">
              <tr>
                <td colSpan={3} className="p-2.5">
                  GRAND TOTAL &amp; GRADE
                </td>
                <td className="p-2.5 text-right tabular-nums">{grandTotal}</td>
                <td className="p-2.5 text-right tabular-nums">{grandObtained}</td>
                <td className="p-2.5 text-right text-brand">
                  {pct}% ({grade.grade})
                </td>
              </tr>
            </tfoot>
          )}
        </table>

        <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 text-center text-xs">
          <div>
            <div className="mx-auto mb-1.5 h-6 w-36 border-b border-slate-400" />
            <p className="font-bold text-ink">Prepared &amp; Checked By</p>
          </div>
          <div>
            <div className="mx-auto mb-1.5 h-6 w-36 border-b border-slate-400" />
            <p className="font-bold text-ink">Principal / BISE Coordinator</p>
          </div>
        </div>
      </div>
    </div>
  );
}
