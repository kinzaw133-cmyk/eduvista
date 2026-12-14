"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PieChartCard, type PieSlice } from "@/components/pie-chart";
import { ExportCsvButton } from "@/components/export-csv-button";
import { ActionForm } from "@/components/action-form";
import { AwardIcon, CalendarCheckIcon, FileTextIcon, PlusIcon, PrinterIcon } from "@/components/icons";
import { computeBiseGrade } from "@/lib/sindh-bise";

interface ClassItem {
  id: string;
  name: string;
}

interface StudentItem {
  id: string;
  gr_number?: string | null;
  roll_number?: string | null;
  full_name: string;
  father_name?: string | null;
  class_id: string | null;
  classes?: { name: string } | null;
}

interface ResultItem {
  id: string;
  student_id: string;
  subject: string;
  marks: number;
  total: number;
  theory_marks?: number;
  theory_total?: number;
  practical_marks?: number;
  practical_total?: number;
}

interface ExamScheduleItem {
  id: string;
  class_id: string;
  subject: string;
  exam_name: string;
  exam_date: string;
  start_time: string;
  room: string;
  total_marks: number;
  classes?: { name: string } | null;
}

export function ExamsResultsClient({
  isStaff,
  classes,
  students,
  results,
  examSchedule,
  subjectsByClass,
  saveMarkAction,
  addExamAction,
}: {
  isStaff: boolean;
  classes: ClassItem[];
  students: StudentItem[];
  results: ResultItem[];
  examSchedule: ExamScheduleItem[];
  subjectsByClass: Record<string, string[]>;
  saveMarkAction: (formData: FormData) => Promise<void>;
  addExamAction: (formData: FormData) => Promise<void>;
}) {
  const [tab, setTab] = useState<"results" | "marks" | "schedule">("results");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [entryClassId, setEntryClassId] = useState<string>(classes[0]?.id ?? "");

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((stu) => {
      if (selectedClass !== "all" && stu.class_id !== selectedClass) return false;
      if (!q) return true;
      return (
        stu.full_name.toLowerCase().includes(q) ||
        String(stu.gr_number ?? "").toLowerCase().includes(q) ||
        String(stu.roll_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [students, selectedClass, search]);

  const visibleStudentIds = useMemo(() => new Set(filteredStudents.map((s) => s.id)), [filteredStudents]);

  const visibleResults = useMemo(
    () => results.filter((r) => visibleStudentIds.has(r.student_id)),
    [results, visibleStudentIds]
  );

  const gradeSlices = useMemo<PieSlice[]>(() => {
    let a1 = 0;
    let a = 0;
    let b = 0;
    let cOrPass = 0;
    let fail = 0;

    for (const r of visibleResults) {
      const pct = Number(r.total) > 0 ? (Number(r.marks) / Number(r.total)) * 100 : 0;
      if (pct >= 80) a1 += 1;
      else if (pct >= 70) a += 1;
      else if (pct >= 60) b += 1;
      else if (pct >= 33) cOrPass += 1;
      else fail += 1;
    }

    return [
      { id: "a1", label: "A-1 (80%+)", value: a1, color: "#10B981", displayValue: `${a1} papers` },
      { id: "a", label: "A (70–79%)", value: a, color: "#2563EB", displayValue: `${a} papers` },
      { id: "b", label: "B (60–69%)", value: b, color: "#8B5CF6", displayValue: `${b} papers` },
      { id: "pass", label: "C / D / E (33–59%)", value: cOrPass, color: "#F59E0B", displayValue: `${cOrPass} papers` },
      { id: "fail", label: "Fail (<33%)", value: fail, color: "#F43F5E", displayValue: `${fail} papers` },
    ];
  }, [visibleResults]);

  const classPerformanceSlices = useMemo<PieSlice[]>(() => {
    const classTotals = new Map<string, { sum: number; count: number; name: string }>();
    for (const stu of filteredStudents) {
      const cname = stu.classes?.name ?? "Unassigned";
      const stuRes = results.filter((r) => r.student_id === stu.id);
      if (!stuRes.length) continue;
      const obt = stuRes.reduce((acc, r) => acc + Number(r.marks ?? 0), 0);
      const tot = stuRes.reduce((acc, r) => acc + Number(r.total ?? 0), 0);
      const pct = tot > 0 ? (obt / tot) * 100 : 0;
      const entry = classTotals.get(cname) ?? { sum: 0, count: 0, name: cname };
      entry.sum += pct;
      entry.count += 1;
      classTotals.set(cname, entry);
    }
    const palette = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#0EA5E9", "#EC4899"];
    return Array.from(classTotals.values()).map((c, idx) => {
      const avg = Math.round(c.sum / c.count);
      return {
        id: c.name,
        label: c.name,
        value: avg,
        color: palette[idx % palette.length],
        displayValue: `${avg}% avg`,
      };
    });
  }, [filteredStudents, results]);

  const csvRows = useMemo(() => {
    const stuMap = new Map(students.map((s) => [s.id, s]));
    return visibleResults.map((r) => {
      const stu = stuMap.get(r.student_id);
      const pct = Number(r.total) > 0 ? Math.round((Number(r.marks) / Number(r.total)) * 100) : 0;
      const g = computeBiseGrade(pct);
      return [
        stu?.gr_number ?? "",
        stu?.full_name ?? "Student",
        stu?.classes?.name ?? "Class",
        r.subject,
        Number(r.marks),
        Number(r.total),
        `${pct}%`,
        g.grade,
      ];
    });
  }, [visibleResults, students]);

  const entryStudents = useMemo(
    () => students.filter((s) => !entryClassId || s.class_id === entryClassId),
    [students, entryClassId]
  );

  const entrySubjects = useMemo(
    () => subjectsByClass[entryClassId] ?? ["Mathematics", "English", "Science", "Urdu", "Sindhi"],
    [subjectsByClass, entryClassId]
  );

  const filteredSchedule = useMemo(
    () =>
      examSchedule.filter(
        (ex) => selectedClass === "all" || ex.class_id === selectedClass
      ),
    [examSchedule, selectedClass]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Exams &amp; Student Results
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View student report cards, enter exam &amp; practical marks, and manage upcoming exam schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename="eduvista-student-results.csv"
            headers={["GR No", "Student", "Class", "Subject", "Obtained", "Total", "Percentage", "Grade"]}
            rows={csvRows}
          />
          <span className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <AwardIcon className="h-4 w-4 text-brand" />
            {visibleResults.length} grades
          </span>
        </div>
      </div>

      {/* Main Module Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "results" as const, label: "Student Results & Report Cards" },
          ...(isStaff ? [{ key: "marks" as const, label: "Enter / Update Exam Marks" }] : []),
          { key: "schedule" as const, label: "Exam Schedule (Date Sheet)" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[44px] rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              tab === item.key
                ? "bg-navy text-white shadow-glow"
                : "bg-white text-slate-600 shadow-bento ring-1 ring-slate-200 hover:bg-blue-50 hover:text-navy"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Class Filter & Search */}
      {(tab === "results" || tab === "schedule") && (
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedClass("all")}
              className={`min-h-[40px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                selectedClass === "all" ? "bg-brand text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50"
              }`}
            >
              All Classes
            </button>
            {classes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedClass(c.id)}
                className={`min-h-[40px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selectedClass === c.id ? "bg-brand text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {tab === "results" && (
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or GR #..."
              className="inp sm:!w-72"
            />
          )}
        </div>
      )}

      {tab === "results" && (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <PieChartCard
              title="Grade Distribution"
              subtitle={`${visibleResults.length} exam papers graded`}
              slices={gradeSlices}
            />
            <PieChartCard
              title="Class Average Score Share"
              subtitle="Average percentage across graded classes"
              slices={classPerformanceSlices}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredStudents.map((stu) => {
              const stuRes = results.filter((r) => r.student_id === stu.id);
              const obt = stuRes.reduce((sum, r) => sum + Number(r.marks ?? 0), 0);
              const tot = stuRes.reduce((sum, r) => sum + Number(r.total ?? 0), 0);
              const pct = tot > 0 ? Math.round((obt / tot) * 100) : 0;
              const grade = computeBiseGrade(pct);

              return (
                <div key={stu.id} className="bento-card flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {stu.gr_number && (
                          <span className="rounded-md bg-navy px-2 py-0.5 text-xs font-bold text-gold">
                            {stu.gr_number}
                          </span>
                        )}
                        <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-brand">
                          {stu.classes?.name ?? "Class"}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold text-ink">{stu.full_name}</h3>
                      {stu.father_name && (
                        <p className="text-xs text-slate-500">Father: {stu.father_name}</p>
                      )}
                    </div>

                    {stuRes.length > 0 ? (
                      <div className="text-right">
                        <span className="inline-block rounded-full bg-emerald-50 px-3.5 py-1 text-sm font-extrabold text-emerald-700">
                          {pct}% · {grade.grade}
                        </span>
                        <p className="mt-1 text-xs font-semibold text-slate-500 tabular-nums">
                          Total: {obt} / {tot}
                        </p>
                      </div>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {stuRes.map((r) => {
                      const subPct = Number(r.total) > 0 ? Math.round((Number(r.marks) / Number(r.total)) * 100) : 0;
                      const subGrade = computeBiseGrade(subPct);
                      return (
                        <div key={r.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                          <span className="font-medium text-ink">{r.subject}</span>
                          <span className="font-bold text-navy tabular-nums">
                            {r.marks}/{r.total} ({subPct}% · {subGrade.grade})
                          </span>
                        </div>
                      );
                    })}
                    {!stuRes.length && (
                      <p className="py-2 text-sm text-slate-400">No marks recorded for this student yet.</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/bise/marksheet/${stu.id}`} className="btn-secondary flex-1">
                      <FileTextIcon className="h-4 w-4" /> Marksheet
                    </Link>
                    <Link href={`/bise/admit-card/${stu.id}`} className="btn flex-1">
                      <PrinterIcon className="h-4 w-4" /> Admit Card
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === "marks" && isStaff && (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">Enter / Update Exam Marks</h2>
              <p className="text-sm text-slate-500">Select a class and enter subject marks (including optional practicals).</p>
            </div>
            <select
              value={entryClassId}
              onChange={(e) => setEntryClassId(e.target.value)}
              className="inp sm:!w-64"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <datalist id="exam-subjects-list">
            {entrySubjects.map((sub) => (
              <option key={sub} value={sub} />
            ))}
          </datalist>

          <div className="divide-y divide-slate-100">
            {entryStudents.map((stu) => (
              <ActionForm
                key={stu.id}
                action={saveMarkAction}
                successTitle="Exam marks saved"
                successText={`Updated marks for ${stu.full_name}`}
                resetOnSuccess={false}
                className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <input type="hidden" name="student_id" value={stu.id} />
                <div className="min-w-[190px]">
                  <p className="text-base font-bold text-ink">{stu.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {stu.gr_number || "Student"} · {stu.classes?.name}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    name="subject"
                    list="exam-subjects-list"
                    defaultValue={entrySubjects[0] ?? "Mathematics"}
                    required
                    placeholder="Subject"
                    className="inp sm:!w-48"
                  />
                  <input
                    name="marks"
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    placeholder="Obtained"
                    className="inp !w-28"
                  />
                  <input
                    name="total"
                    type="number"
                    min={1}
                    defaultValue={100}
                    required
                    placeholder="Total"
                    className="inp !w-24"
                  />
                  <input
                    name="practical_marks"
                    type="number"
                    min={0}
                    defaultValue={0}
                    placeholder="Prac"
                    className="inp !w-24"
                  />
                  <input
                    name="practical_total"
                    type="number"
                    min={0}
                    defaultValue={0}
                    placeholder="P.Max"
                    className="inp !w-24"
                  />
                  <button type="submit" className="btn">
                    Save Score
                  </button>
                </div>
              </ActionForm>
            ))}
          </div>
        </div>
      )}

      {tab === "schedule" && (
        <div className="space-y-4">
          {isStaff && (
            <ActionForm
              action={addExamAction}
              successTitle="Exam date sheet entry added"
              resetOnSuccess
              className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <select name="class_id" required className="inp">
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input name="exam_name" defaultValue="Winter Mid-Term 2026" required placeholder="Exam Title" className="inp" />
              <input name="subject" required placeholder="Subject" className="inp" />
              <input name="exam_date" type="date" required className="inp" />
              <input name="start_time" type="time" defaultValue="09:00" required className="inp" />
              <input name="room" defaultValue="Hall A" placeholder="Room / Hall" className="inp" />
              <input name="total_marks" type="number" min={1} defaultValue={100} placeholder="Total Marks" className="inp" />
              <button type="submit" className="btn">
                <PlusIcon className="h-4 w-4" /> Add Exam Paper
              </button>
            </ActionForm>
          )}

          <div className="card space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <CalendarCheckIcon className="h-5 w-5 text-brand" /> Exam Date Sheet
            </h2>
            <div className="divide-y divide-slate-100">
              {filteredSchedule.map((ex) => (
                <div key={ex.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-bold text-brand">
                        {ex.classes?.name ?? "Class"}
                      </span>
                      <span className="font-bold text-ink">{ex.subject}</span>
                      <span className="text-xs text-slate-500">· {ex.exam_name}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Room: {ex.room} · Max Marks: {ex.total_marks}
                    </p>
                  </div>

                  <span className="rounded-full bg-navy px-4 py-1.5 text-xs font-bold text-gold tabular-nums">
                    {ex.exam_date} · {String(ex.start_time).slice(0, 5)}
                  </span>
                </div>
              ))}
              {!filteredSchedule.length && (
                <p className="py-6 text-center text-sm text-slate-400">No exam schedule entries for this class yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
