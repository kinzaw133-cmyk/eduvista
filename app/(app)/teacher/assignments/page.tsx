import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ClipboardListIcon, PlusIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";

export default async function Page() {
  const { s } = await requireRole("teacher", "admin");
  const [{ data: cl }, { data: a }] = await Promise.all([
    s.from("classes").select("id,name"),
    s.from("assignments").select("*, classes(name)").order("due_date"),
  ]);

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("teacher", "admin");
    await s.from("assignments").insert({
      class_id: f.get("class"),
      title: f.get("title"),
      due_date: f.get("due") || null,
    });
    revalidatePath("/teacher/assignments");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Assignments</h1>
          <p className="text-xs text-slate-500">Publish class homework and track upcoming due dates.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <ClipboardListIcon className="h-4 w-4 text-brand" />
          {a?.length ?? 0} active tasks
        </span>
      </div>

      <ActionForm action={add} successTitle="Assignment published" className="card grid gap-3 md:grid-cols-[180px_1fr_180px_auto]">
        <select name="class" required className="inp">
          {cl?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="title" required placeholder="Assignment title" className="inp" />
        <input name="due" type="date" className="inp" />
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Publish
        </button>
      </ActionForm>

      <div className="grid gap-3 md:grid-cols-2">
        {a?.map((x) => (
          <div key={x.id} className="bento-card flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink">{x.title}</p>
              <p className="mt-1 text-xs text-slate-400">Due {x.due_date ?? "—"}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-brand">
              {x.classes?.name || "Class"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
