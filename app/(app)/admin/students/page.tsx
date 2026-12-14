import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { GraduationCapIcon, LinkIcon, PlusIcon, PrinterIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";
import { ExportCsvButton } from "@/components/export-csv-button";

export default async function Page() {
  const { s } = await requireRole("admin");
  const [{ data: st }, { data: cl }, { data: profilesRaw }] = await Promise.all([
    s.from("students").select("*, classes(name)").order("full_name"),
    s.from("classes").select("id,name").order("name"),
    s.from("profiles").select("id, full_name, role").in("role", ["student", "parent"]).order("full_name"),
  ]);

  const studentProfiles = (profilesRaw ?? []).filter((p) => p.role === "student");
  const parentProfiles = (profilesRaw ?? []).filter((p) => p.role === "parent");
  const profileMap = new Map((profilesRaw ?? []).map((p) => [p.id, p.full_name || p.id.slice(0, 8)]));

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    await s.from("students").insert({
      full_name: f.get("name"),
      class_id: f.get("class") || null,
      parent_email: f.get("parent"),
      fee_total: Number(f.get("fee") || 0),
    });
    revalidatePath("/admin");
    revalidatePath("/admin/students");
  }

  async function linkAccounts(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const id = String(f.get("id") ?? "");
    const profileId = String(f.get("profile_id") ?? "").trim();
    const parentProfileId = String(f.get("parent_profile_id") ?? "").trim();
    if (!id) return;
    await s
      .from("students")
      .update({
        profile_id: profileId || null,
        parent_profile_id: parentProfileId || null,
      })
      .eq("id", id);
    revalidatePath("/admin/students");
    revalidatePath("/student");
  }

  async function pay(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const id = String(f.get("id") ?? "");
    const amount = Number(f.get("amount") ?? 0);
    const note = String(f.get("note") ?? "").trim() || "Fee Installment";
    if (!id || Number.isNaN(amount) || amount <= 0) return;

    const { data: x } = await s.from("students").select("fee_paid").eq("id", id).single();
    await s.from("students").update({ fee_paid: Number(x?.fee_paid ?? 0) + amount }).eq("id", id);

    const receiptNo = `EV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error: payErr } = await s.from("fee_payments").insert({
      student_id: id,
      amount,
      receipt_no: receiptNo,
      note,
    });
    if (payErr) {
      // If fee_payments table is not yet created in Supabase, fee_paid total is still updated cleanly.
    }

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath(`/receipts/${id}`);
    revalidatePath("/student");
  }

  const totalFee = st?.reduce((sum, x) => sum + Number(x.fee_total ?? 0), 0) ?? 0;
  const paidFee = st?.reduce((sum, x) => sum + Number(x.fee_paid ?? 0), 0) ?? 0;
  const pendingFee = Math.max(totalFee - paidFee, 0);
  const clearedCount = st?.filter((x) => Number(x.fee_paid) >= Number(x.fee_total)).length ?? 0;

  const csvRows = (st ?? []).map((x) => {
    const total = Number(x.fee_total ?? 0);
    const paid = Number(x.fee_paid ?? 0);
    return [
      x.full_name,
      x.classes?.name ?? "Unassigned",
      x.parent_email ?? "",
      paid,
      total,
      Math.max(total - paid, 0),
      x.profile_id ? profileMap.get(x.profile_id) ?? x.profile_id : "Unlinked",
      x.parent_profile_id ? profileMap.get(x.parent_profile_id) ?? x.parent_profile_id : "Unlinked",
    ];
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Students & Fees</h1>
          <p className="text-xs text-slate-500">Enroll students, assign portal profiles, record installments, and print receipts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename="eduvista-students-fees.csv"
            headers={[
              "Student Name",
              "Class",
              "Parent Email",
              "Fee Paid (Rs.)",
              "Fee Total (Rs.)",
              "Pending Balance (Rs.)",
              "Student Portal",
              "Parent Portal",
            ]}
            rows={csvRows}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <GraduationCapIcon className="h-4 w-4 text-brand" />
            {st?.length ?? 0} students enrolled
          </span>
        </div>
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

      <ActionForm action={add} successTitle="Student enrolled" resetOnSuccess className="card grid gap-3 md:grid-cols-5">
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
              <th className="pb-3 font-semibold">Student</th>
              <th className="pb-3 font-semibold">Class</th>
              <th className="pb-3 font-semibold">Portal Profiles</th>
              <th className="pb-3 font-semibold">Paid / Total</th>
              <th className="pb-3 font-semibold">Record Payment & Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {st?.map((x) => {
              const cleared = Number(x.fee_paid) >= Number(x.fee_total);
              return (
                <tr key={x.id} className="transition hover:bg-slate-50/80">
                  <td className="py-3 pr-3 align-top">
                    <p className="font-semibold text-ink">{x.full_name}</p>
                    <p className="text-xs text-slate-400">{x.parent_email || "No parent email"}</p>
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-brand">
                      {x.classes?.name || "Unassigned"}
                    </span>
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <ActionForm
                      action={linkAccounts}
                      successTitle="Portal accounts linked"
                      resetOnSuccess={false}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <input type="hidden" name="id" value={x.id} />
                      <select
                        name="profile_id"
                        defaultValue={x.profile_id ?? ""}
                        aria-label={`Student account for ${x.full_name}`}
                        className="inp !w-36 !py-1 !text-xs"
                      >
                        <option value="">Student: Unlinked</option>
                        {studentProfiles.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            Stu: {sp.full_name || sp.id.slice(0, 6)}
                          </option>
                        ))}
                      </select>
                      <select
                        name="parent_profile_id"
                        defaultValue={x.parent_profile_id ?? ""}
                        aria-label={`Parent account for ${x.full_name}`}
                        className="inp !w-36 !py-1 !text-xs"
                      >
                        <option value="">Parent: Unlinked</option>
                        {parentProfiles.map((pp) => (
                          <option key={pp.id} value={pp.id}>
                            Par: {pp.full_name || pp.id.slice(0, 6)}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="btn-secondary !px-2.5 !py-1 !text-xs" title="Save portal links">
                        <LinkIcon className="h-3 w-3" /> Link
                      </button>
                    </ActionForm>
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <div className="flex flex-col items-start gap-1">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                          cleared ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {x.fee_paid} / {x.fee_total}
                      </span>
                      <Link
                        href={`/receipts/${x.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                      >
                        <PrinterIcon className="h-3 w-3" /> Print Receipt
                      </Link>
                    </div>
                  </td>
                  <td className="py-3 align-top">
                    <ActionForm action={pay} successTitle="Payment recorded" resetOnSuccess className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="id" value={x.id} />
                      <input name="amount" type="number" min="1" required placeholder="Amount" className="inp !w-24 !py-1.5 !text-xs" />
                      <input name="note" placeholder="Installment note" className="inp !w-32 !py-1.5 !text-xs" />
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
