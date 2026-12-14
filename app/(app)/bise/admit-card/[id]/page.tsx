import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { PrintButton } from "@/components/print-button";
import { getSamplePortalBundle } from "@/lib/sample-data";
import { BISE_GROUP_SUBJECTS, SINDH_BOARDS, type BiseGroup } from "@/lib/sindh-bise";

export default async function BiseAdmitCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { s } = await requireRole();
  const { id } = await params;

  const { data: liveStudent } = await s
    .from("students")
    .select("*, classes(name, bise_board, bise_group)")
    .eq("id", id)
    .maybeSingle();

  const sample = getSamplePortalBundle();
  const student: any = liveStudent ?? sample.students.find((row) => row.id === id);
  if (!student) notFound();

  const boardId = student.bise_board || student.classes?.bise_board || "Karachi";
  const boardMeta = SINDH_BOARDS.find((b) => b.id === boardId) ?? SINDH_BOARDS[0];
  const group = (student.bise_group || student.classes?.bise_group || "Science (Biology)") as BiseGroup;
  const subjects = BISE_GROUP_SUBJECTS[group] ?? BISE_GROUP_SUBJECTS["Science (Biology)"];
  const seatNo = student.bise_seat_no || `EV-${(student.gr_number || "9001").replace(/\D/g, "")}`;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/bise" className="btn-secondary !text-xs">
          &larr; Back to Sindh BISE
        </Link>
        <PrintButton label="Print Board Admit Card" className="btn !text-xs" />
      </div>

      <div className="card space-y-6 border-2 border-navy/30 p-8 print:border-navy">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-navy/20 pb-4">
          <EduVistaLogo />
          <div className="text-right">
            <p className="text-xs font-extrabold uppercase tracking-wider text-navy">{boardMeta.fullName}</p>
            <p className="mt-1 inline-block rounded-full bg-navy px-3 py-1 text-xs font-bold text-gold">
              PROVISIONAL ADMIT CARD · ANNUAL EXAM 2026
            </p>
            <p className="mt-1 text-xs font-bold text-brand">Seat No: {seatNo}</p>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-[1fr_110px]">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <span className="text-slate-400">Candidate Name</span>
              <p className="font-bold text-ink">{student.full_name}</p>
            </div>
            <div>
              <span className="text-slate-400">Father Name</span>
              <p className="font-bold text-ink">{student.father_name || "Guardian"}</p>
            </div>
            <div>
              <span className="text-slate-400">GR / Registration #</span>
              <p className="font-bold text-navy">{student.gr_number || "GR-1001"}</p>
            </div>
            <div>
              <span className="text-slate-400">Class / Level</span>
              <p className="font-bold text-ink">{student.classes?.name || "Matric"}</p>
            </div>
            <div>
              <span className="text-slate-400">Subject Group</span>
              <p className="font-bold text-brand">{group}</p>
            </div>
            <div>
              <span className="text-slate-400">B-Form / CNIC</span>
              <p className="font-bold text-ink">{student.b_form || "—"}</p>
            </div>
            <div className="sm:col-span-3">
              <span className="text-slate-400">Examination Center</span>
              <p className="font-semibold text-ink">EduVista Model Campus Examination Hall ({boardId} Region)</p>
            </div>
          </div>

          <div className="grid h-28 place-items-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-center text-[10px] font-semibold text-slate-400">
            Passport<br />Photo<br />(Attested)
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-navy">
            STBB Theory & Practical Paper Schedule
          </h2>
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500">
              <tr>
                <th className="p-2">Paper</th>
                <th className="p-2">Subject (STBB)</th>
                <th className="p-2">Theory Max</th>
                <th className="p-2">Practical Max</th>
                <th className="p-2">Timing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjects.map((sub, idx) => (
                <tr key={sub.name}>
                  <td className="p-2 font-semibold text-slate-500">#{idx + 1}</td>
                  <td className="p-2 font-bold text-ink">{sub.name}</td>
                  <td className="p-2 tabular-nums">{sub.theoryMax}</td>
                  <td className="p-2 tabular-nums">{sub.practicalMax > 0 ? sub.practicalMax : "—"}</td>
                  <td className="p-2 text-slate-500">09:00 AM – 12:00 PM</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 text-center text-xs">
          <div>
            <div className="mx-auto mb-1.5 h-6 w-36 border-b border-slate-400" />
            <p className="font-bold text-ink">Principal Signature & Stamp</p>
          </div>
          <div>
            <div className="mx-auto mb-1.5 h-6 w-36 border-b border-slate-400" />
            <p className="font-bold text-ink">Controller of Examinations ({boardId})</p>
          </div>
        </div>
      </div>
    </div>
  );
}
