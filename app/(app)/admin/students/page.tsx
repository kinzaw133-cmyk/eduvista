import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { GraduationCapIcon, PlusIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";

export default async function Page() {
  const { s } = await requireRole("admin");
  const [{ data: st }, { data: cl }] = await Promise.all([
    s.from("students").select("*, classes(name)").order("full_name"),
    s.from("classes").select("id,name"),
  ]);

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("students").insert({
      full_name: f.get("name"),
      class_id: f.get("class") || null,
      parent_email: f.get("parent"),
      fee_total: Number(f.get("fee") || 0),
    });
    revalidatePath("/admin/students");
  }

  async function pay(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const { data: x } = await s.from("students").select("fee_paid").eq("id", f.get("id")).single();
    await s.from("students").update({ fee_paid: Number(x?.fee_paid ?? 0) + Number(f.get("amount")) }).eq("id", f.get("id"));
    revalidatePath("/admin/students");
  }

  const totalFee = st?.reduce((sum, x) => sum + Number(x.fee_total ?? 0), 0) ?? 0;
  const paidFee = st?.reduce((sum, x) => sum + Number(x.fee_paid ?? 0), 0) ?? 0;
  const pendingFee = Math.max(totalFee - paidFee, 0);
  const clearedCount = st?.filter((x) => Number(x.fee_paid) >= Number(x.fee_total)).length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Students & Fees</h1>
          <p className="text-xs text-slate-500">Enroll students, assign classes, and record fee payments.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
          <GraduationCapIcon className="h-4 w-4 text-brand" />
          {st?.length ?? 0} students enrolled
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bento-card">
          <p className="text-xs text-slate-400">Expected Fees</p>
          <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">Rs. {totalFee.toLocaleString()}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Total Collected</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">Rs. {paidFee.toLocaleString()}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Pending Balance</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">Rs. {pendingFee.toLocaleString()}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Fully Paid Students</p>
          <p className="mt-1 text-2xl font-extrabold text-brand tabular-nums">
            {clearedCount} / {st?.length ?? 0}
          </p>
        </div>
      </div>

      <ActionForm action={add} successTitle="Student enrolled" className="card grid gap-3 md:grid-cols-5">
        <input name="name" required placeholder="Student name" className="inp" />
        <select name="class" className="inp">
          <option value="">Class</option>
          {cl?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="parent" type="email" placeholder="Parent email" className="inp" />
        <input name="fee" type="number" min="0" placeholder="Total fee" className="inp" />
        <button className="btn">
          <PlusIcon className="h-4 w-4" /> Enroll student
        </button>
      </ActionForm>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="pb-3 font-semibold">Name</th>
              <th className="pb-3 font-semibold">Class</th>
              <th className="pb-3 font-semibold">Parent</th>
              <th className="pb-3 font-semibold">Paid / Total</th>
              <th className="pb-3 font-semibold">Record payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {st?.map((x) => {
              const cleared = Number(x.fee_paid) >= Number(x.fee_total);
              return (
                <tr key={x.id} className="transition hover:bg-slate-50/80">
                  <td className="py-3 font-semibold text-ink">{x.full_name}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-brand">
                      {x.classes?.name || "Unassigned"}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">{x.parent_email || "—"}</td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                        cleared ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {x.fee_paid} / {x.fee_total}
                    </span>
                  </td>
                  <td className="py-3">
                    <ActionForm action={pay} successTitle="Payment recorded" className="flex items-center gap-2">
                      <input type="hidden" name="id" value={x.id} />
                      <input name="amount" type="number" min="1" required placeholder="Amount" className="inp !w-28 !py-1.5" />
                      <button className="btn !rounded-full !px-3.5 !py-1.5 !text-xs">Add</button>
                    </ActionForm>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
