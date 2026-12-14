import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { AwardIcon, FileTextIcon, PrinterIcon } from "@/components/icons";
import {
  BISE_GROUP_SUBJECTS,
  computeBiseGrade,
  INTER_GROUPS,
  MATRIC_GROUPS,
  SINDH_BOARDS,
  type BiseGroup,
} from "@/lib/sindh-bise";

export default async function SindhBisePage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string; class?: string }>;
}) {
  const { s, p } = await requireRole();
  const { board: filterBoard, class: filterClass } = await searchParams;
  const isStaff = p.role === "admin" || p.role === "teacher";

  const [{ data: classesRaw }, { data: studentsRaw }, { data: resultsRaw }] = await Promise.all([
    s.from("classes").select("*").order("name"),
    s.from("students").select("*, classes(name, level, bise_board, bise_group)").order("gr_number"),
    s.from("results").select("*").order("subject"),
  ]);

  const classes = classesRaw ?? [];
  const allStudents = studentsRaw ?? [];
  const allResults = resultsRaw ?? [];

  const biseStudents = allStudents.filter((stu: any) => {
    if (!isStaff && p.studentId && stu.id !== p.studentId) return false;
    const clsName = String(stu.classes?.name ?? "");
    const isSecondary = /9|10|11|12|matric|inter/i.test(clsName) || Boolean(stu.bise_board);
    if (!isSecondary) return false;
    if (filterClass && stu.class_id !== filterClass) return false;
    if (filterBoard && (stu.bise_board ?? stu.classes?.bise_board) !== filterBoard) return false;
    return true;
  });

  const secondaryClasses = classes.filter((c: any) => /9|10|11|12|matric|inter/i.test(c.name));

  async function updateStudentBise(f: FormData) {
    "use server";
    const { s } = await requireRole("admin", "teacher");
    const studentId = String(f.get("student_id") ?? "").trim();
    const biseBoard = String(f.get("bise_board") ?? "").trim();
    const biseGroup = String(f.get("bise_group") ?? "").trim();
    const biseSeatNo = String(f.get("bise_seat_no") ?? "").trim();
    if (!studentId) return;

    await s
      .from("students")
      .update({
        bise_board: biseBoard || null,
        bise_group: biseGroup || null,
        bise_seat_no: biseSeatNo || null,
      })
      .eq("id", studentId);

    revalidatePath("/bise");
    revalidatePath(`/bise/admit-card/${studentId}`);
    revalidatePath(`/bise/marksheet/${studentId}`);
  }

  async function saveBiseMark(f: FormData) {
    "use server";
    const { s } = await requireRole("admin", "teacher");
    const studentId = String(f.get("student_id") ?? "").trim();
    const subject = String(f.get("subject") ?? "").trim();
    const theoryTotal = Math.max(0, Number(f.get("theory_total") ?? 85));
    const theoryMarks = Math.max(0, Math.min(Number(f.get("theory_marks") ?? 0), theoryTotal));
    const practicalTotal = Math.max(0, Number(f.get("practical_total") ?? 0));
    const practicalMarks = Math.max(0, Math.min(Number(f.get("practical_marks") ?? 0), practicalTotal));
    const total = Math.max(1, theoryTotal + practicalTotal);
    const marks = Math.min(theoryMarks + practicalMarks, total);

    if (!studentId || !subject) return;

    await s
      .from("results")
      .upsert(
        {
          student_id: studentId,
          subject,
          theory_marks: theoryMarks,
          theory_total: theoryTotal,
          practical_marks: practicalMarks,
          practical_total: practicalTotal,
          marks,
          total,
        },
        { onConflict: "student_id,subject" }
      );

    revalidatePath("/bise");
    revalidatePath(`/bise/marksheet/${studentId}`);
    revalidatePath("/student");
  }

  const allGroups: BiseGroup[] = [...MATRIC_GROUPS, ...INTER_GROUPS.filter((g) => g !== "Computer Science")];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Sindh BISE (9th–12th) & STBB Alignment</h1>
          <p className="text-xs text-slate-500">
            Karachi, Hyderabad, Sukkur, Larkana, Mirpurkhas & Shaheed Benazirabad boards — Subject groups, theory/practical marks, Admit Cards & Marksheets.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <AwardIcon className="h-4 w-4 text-brand" />
          {biseStudents.length} Matric / Inter candidates
        </span>
      </div>

      {/* Board Filter Pills */}
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/bise"
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              !filterBoard && !filterClass ? "bg-navy text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
            }`}
          >
            All Sindh Boards
          </Link>
          {SINDH_BOARDS.map((b) => (
            <Link
              key={b.id}
              href={`/bise?board=${encodeURIComponent(b.id)}`}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filterBoard === b.id ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
              }`}
            >
              {b.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
          <span className="text-[11px] font-semibold text-slate-400">Level:</span>
          {secondaryClasses.map((c: any) => (
            <Link
              key={c.id}
              href={`/bise?class=${c.id}`}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filterClass === c.id ? "bg-navy text-gold" : "bg-slate-50 text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Candidates List */}
      <div className="grid gap-4">
        {biseStudents.map((stu: any) => {
          const board = stu.bise_board || stu.classes?.bise_board || "Karachi";
          const group = (stu.bise_group || stu.classes?.bise_group || "Science (Biology)") as BiseGroup;
          const subjects = BISE_GROUP_SUBJECTS[group] ?? BISE_GROUP_SUBJECTS["Science (Biology)"];
          const stuResults = allResults.filter((r: any) => r.student_id === stu.id);
          const totalObt = stuResults.reduce((sum: number, r: any) => sum + Number(r.marks ?? 0), 0);
          const totalMax = stuResults.reduce((sum: number, r: any) => sum + Number(r.total ?? 0), 0);
          const pct = totalMax > 0 ? Math.round((totalObt / totalMax) * 100) : 0;
          const biseGrade = computeBiseGrade(pct);

          return (
            <div key={stu.id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-navy px-2 py-0.5 text-[10px] font-bold text-gold">
                      {stu.gr_number || "GR"}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                      {board} Board
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {group}
                    </span>
                    {stu.bise_seat_no && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-ink">
                        Seat #{stu.bise_seat_no}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-ink">
                    {stu.full_name} <span className="text-xs font-normal text-slate-500">({stu.classes?.name})</span>
                  </h2>
                  <p className="text-xs text-slate-500">Father: {stu.father_name || "Guardian"} · B-Form: {stu.b_form || "—"}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {stuResults.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      {totalObt}/{totalMax} ({pct}% · {biseGrade.grade})
                    </span>
                  )}
                  <Link href={`/bise/admit-card/${stu.id}`} className="btn-secondary !py-1.5 !text-xs">
                    <PrinterIcon className="h-3.5 w-3.5" /> Admit Card
                  </Link>
                  <Link href={`/bise/marksheet/${stu.id}`} className="btn !py-1.5 !text-xs">
                    <FileTextIcon className="h-3.5 w-3.5" /> BISE Marksheet
                  </Link>
                </div>
              </div>

              {isStaff && (
                <div className="grid gap-3 lg:grid-cols-2">
                  <ActionForm
                    action={updateStudentBise}
                    successTitle="BISE profile updated"
                    resetOnSuccess={false}
                    className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50/80 p-3"
                  >
                    <input type="hidden" name="student_id" value={stu.id} />
                    <select name="bise_board" defaultValue={board} className="inp !w-36 !py-1.5 !text-xs">
                      {SINDH_BOARDS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <select name="bise_group" defaultValue={group} className="inp !w-40 !py-1.5 !text-xs">
                      {allGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <input
                      name="bise_seat_no"
                      defaultValue={stu.bise_seat_no ?? ""}
                      placeholder="Seat # (e.g. KHI-90412)"
                      className="inp !w-36 !py-1.5 !text-xs"
                    />
                    <button type="submit" className="btn-secondary !py-1.5 !text-xs">
                      Save Board Info
                    </button>
                  </ActionForm>

                  <ActionForm
                    action={saveBiseMark}
                    successTitle="Theory & practical marks saved"
                    className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-50/80 p-3"
                  >
                    <input type="hidden" name="student_id" value={stu.id} />
                    <select name="subject" className="inp !w-36 !py-1.5 !text-xs" defaultValue={subjects[0]?.name}>
                      {subjects.map((sub) => (
                        <option key={sub.name} value={sub.name}>
                          {sub.name} ({sub.theoryMax}+{sub.practicalMax})
                        </option>
                      ))}
                    </select>
                    <input name="theory_marks" type="number" min="0" required placeholder="Theory" className="inp !w-20 !py-1.5 !text-xs" />
                    <input name="theory_total" type="number" min="1" defaultValue="85" placeholder="Max T" className="inp !w-16 !py-1.5 !text-xs" />
                    <input name="practical_marks" type="number" min="0" defaultValue="0" placeholder="Prac" className="inp !w-16 !py-1.5 !text-xs" />
                    <input name="practical_total" type="number" min="0" defaultValue="15" placeholder="Max P" className="inp !w-16 !py-1.5 !text-xs" />
                    <button type="submit" className="btn !py-1.5 !text-xs">
                      Save Marks
                    </button>
                  </ActionForm>
                </div>
              )}

              {stuResults.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stuResults.map((r: any) => (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1 text-xs"
                    >
                      <strong className="text-ink">{r.subject}:</strong>
                      <span className="font-bold text-brand tabular-nums">
                        {r.marks}/{r.total}
                      </span>
                      {Number(r.practical_total ?? 0) > 0 && (
                        <span className="text-[10px] text-slate-400">
                          (T:{r.theory_marks}/{r.theory_total} + P:{r.practical_marks}/{r.practical_total})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {!biseStudents.length && (
          <div className="card py-10 text-center text-xs text-slate-400">
            No Matric/Inter (Grades 9–12) students matched the selected filter.
          </div>
        )}
      </div>
    </div>
  );
}
