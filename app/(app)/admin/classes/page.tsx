import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { BookOpenIcon, PlusIcon, VideoIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";

export default async function Page() {
  const { s } = await requireRole("admin");
  const [{ data: c }, { data: st }, { data: tt }] = await Promise.all([
    s.from("classes").select("*, subjects(name)").order("name"),
    s.from("students").select("id, class_id"),
    s.from("timetable").select("class_id, subject, day, start_time"),
  ]);

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("classes").insert({ name: f.get("name"), zoom_link: f.get("zoom") });
    revalidatePath("/admin");
    revalidatePath("/admin/classes");
  }

  async function setZoom(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("classes").update({ zoom_link: f.get("zoom") }).eq("id", f.get("id"));
    revalidatePath("/admin/classes");
  }

  async function addSub(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("subjects").insert({ class_id: f.get("id"), name: f.get("subject") });
    revalidatePath("/admin/classes");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Classes, Subjects & Zoom</h1>
          <p className="text-xs text-slate-500">Organize classrooms, curriculum subjects, and live Zoom links.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <BookOpenIcon className="h-4 w-4 text-brand" />
          {c?.length ?? 0} classes
        </span>
      </div>

      <ActionForm action={add} successTitle="Class added" className="card grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
        <input name="name" required placeholder="Class (e.g. Grade 5)" className="inp" />
        <input name="zoom" placeholder="Zoom link (https://...)" className="inp" />
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Add class
        </button>
      </ActionForm>

      <div className="grid gap-4 md:grid-cols-2">
        {c?.map((x) => {
          const studentCount = st?.filter((row) => row.class_id === x.id).length ?? 0;
          const schedule = tt?.filter((row) => row.class_id === x.id) ?? [];
          return (
            <div key={x.id} className="bento-card space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-ink">{x.name}</h2>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {studentCount} students
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {x.subjects?.length ? (
                      x.subjects.map((q: any, idx: number) => (
                        <span key={idx} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                          {q.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No subjects added</span>
                    )}
                  </div>
                  {schedule.length > 0 && (
                    <p className="mt-2 text-[11px] text-slate-400">
                      Next: {schedule.map((slot) => `${slot.day} ${slot.start_time} (${slot.subject})`).join(" · ")}
                    </p>
                  )}
                </div>
                {x.zoom_link && (
                  <a
                    href={x.zoom_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-lime shrink-0"
                  >
                    <VideoIcon className="h-3.5 w-3.5" /> Open Zoom
                  </a>
                )}
              </div>

              <ActionForm action={addSub} successTitle="Subject added" className="flex gap-2">
                <input type="hidden" name="id" value={x.id} />
                <input name="subject" required placeholder="Add subject" className="inp" />
                <button className="btn !rounded-xl !px-3.5">Add</button>
              </ActionForm>

              <ActionForm action={setZoom} successTitle="Zoom link saved" resetOnSuccess={false} className="flex gap-2">
                <input type="hidden" name="id" value={x.id} />
                <input name="zoom" defaultValue={x.zoom_link ?? ""} placeholder="Zoom link" className="inp" />
                <button className="btn !rounded-xl !bg-indigo-600 !px-3.5">Save</button>
              </ActionForm>
            </div>
          );
        })}
      </div>
    </div>
  );
}
