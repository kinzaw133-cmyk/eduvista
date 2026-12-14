import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { CalendarCheckIcon, LinkIcon, PlusIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";

export default async function Page() {
  const { s } = await requireRole("admin");
  const [{ data: t }, { data: tt }, { data: profilesRaw }] = await Promise.all([
    s.from("teachers").select("*").order("full_name"),
    s.from("timetable").select("*, teachers(full_name), classes(name)").order("day"),
    s.from("profiles").select("id, full_name, role").eq("role", "teacher").order("full_name"),
  ]);

  const teacherProfiles = profilesRaw ?? [];
  const profileNameMap = new Map(teacherProfiles.map((pr) => [pr.id, pr.full_name || "Teacher Account"]));

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const profileId = String(f.get("profile_id") ?? "").trim();
    await s.from("teachers").insert({
      full_name: f.get("name"),
      department: f.get("department"),
      designation: String(f.get("designation") ?? "").trim() || null,
      cnic: String(f.get("cnic") ?? "").trim() || null,
      phone: String(f.get("phone") ?? "").trim() || null,
      base_salary: Number(f.get("base_salary") || 50000),
      profile_id: profileId || null,
    });
    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
    revalidatePath("/admin/staff-compliance");
    revalidatePath("/teacher");
  }

  async function linkProfile(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const id = String(f.get("id") ?? "");
    const profileId = String(f.get("profile_id") ?? "").trim();
    if (!id) return;
    await s.from("teachers").update({ profile_id: profileId || null }).eq("id", id);
    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
    revalidatePath("/teacher");
  }

  async function del(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("teachers").delete().eq("id", f.get("id"));
    revalidatePath("/admin");
    revalidatePath("/admin/teachers");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Faculty & Teachers</h1>
          <p className="text-xs text-slate-500">Add faculty, assign Teacher portal profiles, and view weekly timetable assignments.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <UsersIcon className="h-4 w-4 text-brand" />
          {t?.length ?? 0} total teachers
        </span>
      </div>

      <ActionForm action={add} successTitle="Teacher added" resetOnSuccess className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="name" required placeholder="Full name" className="inp" />
        <input name="department" placeholder="Department (e.g. Mathematics)" className="inp" />
        <input name="designation" placeholder="Designation (e.g. Lecturer)" className="inp" />
        <input name="cnic" placeholder="CNIC (42201-xxxxxxx-x)" className="inp" />
        <input name="phone" placeholder="Phone (0300...)" className="inp" />
        <input name="base_salary" type="number" min="0" defaultValue="55000" placeholder="Monthly Salary (Rs.)" className="inp" />
        <select name="profile_id" className="inp" defaultValue="">
          <option value="">Assign portal profile (optional)</option>
          {teacherProfiles.map((pr) => (
            <option key={pr.id} value={pr.id}>
              {pr.full_name || pr.id.slice(0, 8)}
            </option>
          ))}
        </select>
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Add teacher
        </button>
      </ActionForm>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {t?.map((x) => {
          const initials = String(x.full_name ?? "T")
            .split(" ")
            .map((p: string) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          const linkedLabel = x.profile_id ? profileNameMap.get(x.profile_id) ?? "Linked User" : null;

          return (
            <div key={x.id} className="bento-card flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-indigo-400 text-xs font-bold text-white shadow-sm">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{x.full_name}</p>
                    <p className="truncate text-xs text-slate-400">{x.department || "General Faculty"}</p>
                  </div>
                </div>
                <ActionForm
                  action={del}
                  confirmTitle="Delete teacher?"
                  confirmText={`Remove ${x.full_name} from faculty records?`}
                  confirmButtonText="Yes, delete"
                  danger
                  successTitle="Teacher removed"
                >
                  <input type="hidden" name="id" value={x.id} />
                  <button className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white">
                    <TrashIcon className="h-3.5 w-3.5" /> Delete
                  </button>
                </ActionForm>
              </div>

              <ActionForm
                action={linkProfile}
                successTitle="Faculty account updated"
                resetOnSuccess={false}
                className="flex items-center gap-2 border-t border-slate-100 pt-2.5"
              >
                <input type="hidden" name="id" value={x.id} />
                <LinkIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <select name="profile_id" defaultValue={x.profile_id ?? ""} className="inp !py-1.5 !text-xs">
                  <option value="">Unassigned profile</option>
                  {teacherProfiles.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.full_name || pr.id.slice(0, 8)}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-secondary shrink-0 !px-2.5 !py-1.5 !text-xs">
                  {linkedLabel ? "Saved" : "Link"}
                </button>
              </ActionForm>
            </div>
          );
        })}
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarCheckIcon className="h-4 w-4 text-brand" />
            Weekly Faculty Timetable
          </h2>
          <span className="text-xs text-slate-400">{tt?.length ?? 0} scheduled sessions</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {tt?.map((slot) => (
            <div key={slot.id} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="rounded-full bg-navy px-2 py-0.5 text-white">{slot.day}</span>
                <span className="text-slate-400 tabular-nums">{String(slot.start_time).slice(0, 5)}</span>
              </div>
              <p className="mt-2 truncate text-xs font-bold text-ink">{slot.subject}</p>
              <p className="truncate text-[11px] text-brand">{slot.classes?.name}</p>
              <p className="mt-1 truncate text-[11px] text-slate-400">{slot.teachers?.full_name}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
