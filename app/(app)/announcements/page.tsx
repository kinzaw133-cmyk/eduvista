import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { LANG_COOKIE, normalizeLanguage, TRANSLATIONS } from "@/lib/i18n";
import { ActionForm } from "@/components/action-form";
import { BookOpenIcon, MegaphoneIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { getSamplePortalBundle } from "@/lib/sample-data";

const AUDIENCE_BADGE: Record<string, string> = {
  all: "bg-blue-50 text-brand",
  teachers: "bg-violet-50 text-violet-700",
  students: "bg-emerald-50 text-emerald-700",
  parents: "bg-amber-50 text-amber-700",
};

export default async function AnnouncementsPage() {
  const { s, p } = await requireRole();
  const cookieStore = await cookies();
  const lang = normalizeLanguage(cookieStore.get(LANG_COOKIE)?.value);
  const t = TRANSLATIONS[lang];
  const [annRes, clRes] = await Promise.all([
    s.from("announcements").select("*, classes(name)").order("created_at", { ascending: false }),
    s.from("classes").select("id, name").order("name"),
  ]);

  const sample = getSamplePortalBundle();
  const tableUnavailable = Boolean(annRes.error);
  const usingSample = tableUnavailable || !annRes.data?.length;
  const allRows = tableUnavailable
    ? sample.announcements
    : annRes.data?.length
      ? annRes.data
      : sample.announcements;
  const classes = clRes.data?.length ? clRes.data : sample.classes;

  const canPost = p.role === "admin" || p.role === "teacher";
  const visible = allRows.filter((item) => {
    if (p.role === "admin") return true;
    if (p.role === "teacher") return item.audience === "all" || item.audience === "teachers" || item.author_id === p.id;
    if (p.role === "parent") return item.audience === "all" || item.audience === "parents";
    return item.audience === "all" || item.audience === "students";
  });

  async function publish(f: FormData) {
    "use server";
    const { s, p } = await requireRole("admin", "teacher");
    const title = String(f.get("title") ?? "").trim();
    const body = String(f.get("body") ?? "").trim();
    const audience = String(f.get("audience") ?? "all").trim();
    const classId = String(f.get("class_id") ?? "").trim();
    if (!title || !body) return;

    await s.from("announcements").insert({
      title,
      body,
      audience,
      class_id: classId || null,
      author_id: p.id,
      author_name: p.full_name ?? "School Office",
    });

    revalidatePath("/announcements");
    revalidatePath("/admin");
    revalidatePath("/teacher");
    revalidatePath("/student");
  }

  async function remove(f: FormData) {
    "use server";
    const { s, p } = await requireRole("admin", "teacher");
    const id = String(f.get("id") ?? "");
    if (!id) return;
    const query = s.from("announcements").delete().eq("id", id);
    if (p.role !== "admin") {
      query.eq("author_id", p.id);
    }
    await query;

    revalidatePath("/announcements");
    revalidatePath("/admin");
    revalidatePath("/teacher");
    revalidatePath("/student");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{t.announcements.title}</h1>
          <p className="text-xs text-slate-500">
            {tableUnavailable
              ? "Previewing sample notices. Run supabase/schema.sql in Supabase SQL Editor to persist live announcements."
              : usingSample
                ? "Showing sample school notices until your first campus announcement is published."
                : "Official circulars, exam schedules, PTMs, and class updates across EduVista."}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <MegaphoneIcon className="h-4 w-4 text-brand" />
          {visible.length} {t.announcements.visible}
        </span>
      </div>

      {canPost && !tableUnavailable && (
        <ActionForm
          action={publish}
          successTitle="Announcement published"
          resetOnSuccess
          className="card space-y-3"
        >
          <div className="flex items-center gap-2">
            <MegaphoneIcon className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-bold text-ink">{t.announcements.postNew}</h2>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <input name="title" required placeholder="Headline (e.g. Winter Break Dates)" className="inp" />
            <select name="audience" className="inp" defaultValue="all">
              <option value="all">Audience: Everyone</option>
              <option value="students">Audience: Students</option>
              <option value="parents">Audience: Parents</option>
              <option value="teachers">Audience: Teachers</option>
            </select>
            <select name="class_id" className="inp" defaultValue="">
              <option value="">All classes (Campus-wide)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} only
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <textarea
              name="body"
              rows={2}
              required
              placeholder="Write the full announcement details, dates, or action items..."
              className="inp flex-1"
            />
            <button type="submit" className="btn shrink-0">
              <PlusIcon className="h-4 w-4" /> {t.announcements.publish}
            </button>
          </div>
        </ActionForm>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((item) => {
          const canDelete = !usingSample && (p.role === "admin" || item.author_id === p.id);
          const dateLabel = item.created_at
            ? new Date(item.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recent";
          const clsName = (item.classes as { name?: string } | null)?.name;

          return (
            <article key={item.id} className="bento-card flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        AUDIENCE_BADGE[item.audience] ?? "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.audience}
                    </span>
                    {clsName && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        <BookOpenIcon className="h-3 w-3 text-slate-400" /> {clsName}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">{dateLabel}</span>
                </div>

                <h3 className="text-base font-bold text-ink">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{item.body}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                <span>
                  {t.announcements.postedBy} {item.author_name || "School Office"}
                </span>

                {canDelete && (
                  <ActionForm
                    action={remove}
                    successTitle="Announcement removed"
                    confirmTitle="Delete announcement?"
                    confirmText={`Remove "${item.title}" from the notice board?`}
                    confirmButtonText="Delete"
                    danger
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-500 hover:bg-rose-50"
                    >
                      <TrashIcon className="h-3.5 w-3.5" /> Remove
                    </button>
                  </ActionForm>
                )}
              </div>
            </article>
          );
        })}

        {!visible.length && (
          <div className="card col-span-full py-10 text-center text-sm text-slate-400">
            No announcements posted for your portal yet.
          </div>
        )}
      </div>
    </div>
  );
}
