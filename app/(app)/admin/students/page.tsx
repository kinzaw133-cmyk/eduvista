import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import {
  BadgeCheckIcon,
  CreditCardIcon,
  FileTextIcon,
  GraduationCapIcon,
  LinkIcon,
  PlusIcon,
  PrinterIcon,
  ShieldAlertIcon,
  SmartphoneIcon,
} from "@/components/icons";
import { ActionForm } from "@/components/action-form";
import { ExportCsvButton } from "@/components/export-csv-button";

function waPhone(raw?: string | null): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  if (digits.startsWith("92")) return digits;
  return `92${digits}`;
}

export default async function StudentsGrFeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; class?: string; view?: string }>;
}) {
  const { s } = await requireRole("admin");
  const { q: rawQ, class: filterClass, view: rawView } = await searchParams;
  const searchQ = (rawQ ?? "").trim().toLowerCase();
  const activeView = rawView === "defaulters" || rawView === "verify" ? rawView : "all";

  const [{ data: st }, { data: cl }, { data: profilesRaw }, verRes] = await Promise.all([
    s.from("students").select("*, classes(name)").order("gr_number"),
    s.from("classes").select("id,name").order("name"),
    s.from("profiles").select("id, full_name, role").in("role", ["student", "parent"]).order("full_name"),
    s.from("payment_verifications").select("*, students(full_name, gr_number)").order("submitted_at", { ascending: false }),
  ]);

  const allStudents = st ?? [];
  const verifications = verRes.error ? [] : verRes.data ?? [];
  const pendingVerifications = verifications.filter((v: any) => v.status === "pending");

  const studentProfiles = (profilesRaw ?? []).filter((p) => p.role === "student");
  const parentProfiles = (profilesRaw ?? []).filter((p) => p.role === "parent");
  const profileMap = new Map((profilesRaw ?? []).map((p) => [p.id, p.full_name || p.id.slice(0, 8)]));

  const filteredStudents = allStudents.filter((x: any) => {
    if (filterClass && x.class_id !== filterClass) return false;
    if (activeView === "defaulters" && Number(x.fee_paid ?? 0) >= Number(x.fee_total ?? 0)) return false;
    if (!searchQ) return true;
    return (
      String(x.full_name ?? "").toLowerCase().includes(searchQ) ||
      String(x.gr_number ?? "").toLowerCase().includes(searchQ) ||
      String(x.father_name ?? "").toLowerCase().includes(searchQ) ||
      String(x.b_form ?? "").toLowerCase().includes(searchQ) ||
      String(x.whatsapp_number ?? "").toLowerCase().includes(searchQ)
    );
  });

  const defaulters = allStudents.filter((x: any) => Number(x.fee_total ?? 0) > Number(x.fee_paid ?? 0));

  async function add(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const grNumber = String(f.get("gr_number") ?? "").trim();
    const rollNumber = String(f.get("roll_number") ?? "").trim();
    await s.from("students").insert({
      gr_number: grNumber || undefined,
      roll_number: rollNumber || undefined,
      full_name: String(f.get("name") ?? "").trim(),
      father_name: String(f.get("father_name") ?? "").trim() || null,
      gender: String(f.get("gender") ?? "male") === "female" ? "female" : "male",
      b_form: String(f.get("b_form") ?? "").trim() || null,
      father_cnic: String(f.get("father_cnic") ?? "").trim() || null,
      whatsapp_number: String(f.get("whatsapp_number") ?? "").trim() || null,
      portal_pin: String(f.get("portal_pin") ?? "").trim() || "1234",
      date_of_birth: String(f.get("dob") ?? "").trim() || null,
      admission_date: new Date().toISOString().slice(0, 10),
      class_id: f.get("class") || null,
      parent_email: String(f.get("parent") ?? "").trim() || null,
      fee_total: Number(f.get("fee") || 0),
    });
    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath("/admin/staff-compliance");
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
    const method = String(f.get("method") ?? "Bank Challan").trim();
    const refNo = String(f.get("reference_no") ?? "").trim();
    const note = String(f.get("note") ?? "").trim() || "Fee Installment";
    if (!id || Number.isNaN(amount) || amount <= 0) return;

    const { data: x } = await s.from("students").select("fee_paid").eq("id", id).single();
    await s.from("students").update({ fee_paid: Number(x?.fee_paid ?? 0) + amount }).eq("id", id);

    const receiptNo = `EV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    await s.from("fee_payments").insert({
      student_id: id,
      amount,
      receipt_no: receiptNo,
      method,
      reference_no: refNo || null,
      note,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath(`/receipts/${id}`);
    revalidatePath(`/challan/${id}`);
    revalidatePath("/student");
  }

  async function reviewPayment(f: FormData) {
    "use server";
    const { s } = await requireRole("admin");
    const vid = String(f.get("vid") ?? "");
    const decision = String(f.get("decision") ?? "verified");
    if (!vid) return;

    const { data: pv } = await s.from("payment_verifications").select("*").eq("id", vid).maybeSingle();
    if (!pv || pv.status !== "pending") return;

    await s.from("payment_verifications").update({ status: decision }).eq("id", vid);

    if (decision === "verified") {
      const { data: stu } = await s.from("students").select("fee_paid").eq("id", pv.student_id).single();
      await s
        .from("students")
        .update({ fee_paid: Number(stu?.fee_paid ?? 0) + Number(pv.amount ?? 0) })
        .eq("id", pv.student_id);

      const receiptNo = `EV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      await s.from("fee_payments").insert({
        student_id: pv.student_id,
        amount: Number(pv.amount ?? 0),
        receipt_no: receiptNo,
        method: pv.method,
        reference_no: pv.reference_no,
        note: `${pv.method} verified (${pv.reference_no})`,
      });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath("/student");
    revalidatePath(`/receipts/${pv.student_id}`);
    revalidatePath(`/challan/${pv.student_id}`);
  }

  const totalFee = allStudents.reduce((sum, x) => sum + Number(x.fee_total ?? 0), 0);
  const paidFee = allStudents.reduce((sum, x) => sum + Number(x.fee_paid ?? 0), 0);
  const pendingFee = Math.max(totalFee - paidFee, 0);
  const clearedCount = allStudents.filter((x) => Number(x.fee_paid) >= Number(x.fee_total)).length;

  const csvRows = filteredStudents.map((x: any) => {
    const total = Number(x.fee_total ?? 0);
    const paid = Number(x.fee_paid ?? 0);
    return [
      x.gr_number ?? "",
      x.roll_number ?? "",
      x.full_name,
      x.father_name ?? "",
      x.gender ?? "",
      x.b_form ?? "",
      x.father_cnic ?? "",
      x.whatsapp_number ?? "",
      x.classes?.name ?? "Unassigned",
      paid,
      total,
      Math.max(total - paid, 0),
      x.profile_id ? profileMap.get(x.profile_id) ?? x.profile_id : "Unassigned",
      x.parent_profile_id ? profileMap.get(x.parent_profile_id) ?? x.parent_profile_id : "Unassigned",
    ];
  });

  const defaulterCsvRows = defaulters.map((x: any) => {
    const total = Number(x.fee_total ?? 0);
    const paid = Number(x.fee_paid ?? 0);
    return [
      x.gr_number ?? "",
      x.full_name,
      x.father_name ?? "",
      x.classes?.name ?? "Unassigned",
      x.whatsapp_number ?? "",
      paid,
      total,
      Math.max(total - paid, 0),
    ];
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Sindh GR Register, Fees & Certificates</h1>
          <p className="text-xs text-slate-500">
            Manage GR Numbers, B-Form, Father CNIC, 3-Copy Bank Challans, JazzCash/Easypaisa/Raast verification, Defaulters & SLC/Bonafide certificates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton
            filename="eduvista-gr-register-fees.csv"
            headers={[
              "GR Number",
              "Roll No",
              "Student Name",
              "Father Name",
              "Gender",
              "B-Form",
              "Father CNIC",
              "WhatsApp",
              "Class",
              "Fee Paid (Rs.)",
              "Fee Total (Rs.)",
              "Pending Balance (Rs.)",
              "Student Portal",
              "Parent Portal",
            ]}
            rows={csvRows}
          />
          <ExportCsvButton
            filename="eduvista-fee-defaulters.csv"
            headers={["GR Number", "Student", "Father Name", "Class", "WhatsApp", "Paid (Rs.)", "Total (Rs.)", "Pending Balance (Rs.)"]}
            rows={defaulterCsvRows}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <GraduationCapIcon className="h-4 w-4 text-brand" />
            {allStudents.length} GR records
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
          <p className="text-xs text-slate-400">Pending / Defaulters ({defaulters.length})</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">Rs. {pendingFee.toLocaleString()}</p>
        </div>
        <div className="bento-card">
          <p className="text-xs text-slate-400">Pending Wallet Verifications</p>
          <p className="mt-1 text-2xl font-extrabold text-brand tabular-nums">
            {pendingVerifications.length} requests · {clearedCount}/{allStudents.length} cleared
          </p>
        </div>
      </div>

      {/* Enroll New Student into GR Register */}
      <ActionForm action={add} successTitle="Student registered in GR" resetOnSuccess className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Admit Student to General Register (GR)</h2>
          <span className="text-[11px] text-slate-400">Default parent/student PIN: 1234 (editable)</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input name="gr_number" placeholder={`GR Number (auto: GR-${1001 + allStudents.length})`} className="inp" />
          <input name="roll_number" placeholder="Roll No (e.g. 05-03)" className="inp" />
          <input name="name" required placeholder="Student full name" className="inp" />
          <input name="father_name" required placeholder="Father / Guardian name" className="inp" />
          <select name="gender" className="inp" defaultValue="male">
            <option value="male">Gender: Boy (Male)</option>
            <option value="female">Gender: Girl (Female)</option>
          </select>
          <input name="b_form" placeholder="Student B-Form (42201-xxxxxxx-x)" className="inp" />
          <input name="father_cnic" placeholder="Father CNIC (42201-xxxxxxx-x)" className="inp" />
          <input name="whatsapp_number" placeholder="WhatsApp / Phone (03001234567)" className="inp" />
          <select name="class" className="inp">
            <option value="">Select Class</option>
            {cl?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input name="dob" type="date" className="inp" title="Date of birth" />
          <input name="portal_pin" defaultValue="1234" placeholder="4-digit Portal PIN" className="inp" />
          <input name="fee" type="number" min="0" placeholder="Total fee (Rs.)" className="inp" />
        </div>
        <div className="flex justify-end">
          <button className="btn">
            <PlusIcon className="h-4 w-4" /> Enroll in GR Register
          </button>
        </div>
      </ActionForm>

      {/* Pending JazzCash / Easypaisa / Raast / Bank Verification Queue */}
      {pendingVerifications.length > 0 && (
        <div className="card space-y-3 border-amber-200 bg-amber-50/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <CreditCardIcon className="h-4 w-4 text-amber-600" />
              Local Payment Verification Queue (JazzCash / Easypaisa / Raast / Bank)
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {pendingVerifications.length} pending
            </span>
          </div>

          <div className="divide-y divide-amber-200/60">
            {pendingVerifications.map((pv: any) => (
              <div key={pv.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-ink">
                    {pv.students?.full_name ?? "Student"}{" "}
                    <span className="text-xs text-slate-500">({pv.students?.gr_number ?? ""})</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong className="text-brand">{pv.method}</strong> · Ref/TID:{" "}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-navy">{pv.reference_no}</code> ·{" "}
                    Sender: {pv.sender_account || "—"} {pv.note ? `· ${pv.note}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-ink ring-1 ring-slate-200 tabular-nums">
                    Rs. {Number(pv.amount).toLocaleString()}
                  </span>
                  <ActionForm action={reviewPayment} successTitle="Payment verified & credited" resetOnSuccess={false}>
                    <input type="hidden" name="vid" value={pv.id} />
                    <input type="hidden" name="decision" value="verified" />
                    <button className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                      <BadgeCheckIcon className="h-3.5 w-3.5" /> Verify
                    </button>
                  </ActionForm>
                  <ActionForm action={reviewPayment} successTitle="Submission rejected" resetOnSuccess={false} danger>
                    <input type="hidden" name="vid" value={pv.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <button className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white">
                      Reject
                    </button>
                  </ActionForm>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & View Filter Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: `All GR Records (${allStudents.length})` },
            { key: "defaulters", label: `Fee Defaulters (${defaulters.length})` },
          ].map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/students?view=${tab.key}${filterClass ? `&class=${filterClass}` : ""}${searchQ ? `&q=${encodeURIComponent(searchQ)}` : ""}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeView === tab.key
                  ? "bg-navy text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-blue-50"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <form method="GET" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="view" value={activeView} />
          <select name="class" defaultValue={filterClass ?? ""} className="inp !w-40 !py-1.5 !text-xs">
            <option value="">All Classes</option>
            {cl?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            name="q"
            defaultValue={rawQ ?? ""}
            placeholder="Search GR #, Name, B-Form, WhatsApp..."
            className="inp !w-60 !py-1.5 !text-xs"
          />
          <button type="submit" className="btn-secondary !py-1.5 !text-xs">
            Filter
          </button>
        </form>
      </div>

      {/* GR Register, Fee Challans, Defaulters & Certificates Table */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="pb-3 pr-3 font-semibold">GR & Student</th>
              <th className="pb-3 pr-3 font-semibold">B-Form / Father CNIC</th>
              <th className="pb-3 pr-3 font-semibold">Class & Portal</th>
              <th className="pb-3 pr-3 font-semibold">Fees / Challan</th>
              <th className="pb-3 pr-3 font-semibold">Certificates</th>
              <th className="pb-3 font-semibold">Record Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredStudents.map((x: any) => {
              const total = Number(x.fee_total ?? 0);
              const paid = Number(x.fee_paid ?? 0);
              const pending = Math.max(total - paid, 0);
              const cleared = paid >= total && total > 0;
              const phone = waPhone(x.whatsapp_number);
              const reminderMsg = encodeURIComponent(
                `Assalam-o-Alaikum, EduVista School Fee Reminder for ${x.full_name} (${x.gr_number ?? ""}): Pending fee balance is Rs. ${pending.toLocaleString()}. Please submit via Bank Challan, JazzCash, Easypaisa or Raast.`
              );

              return (
                <tr key={x.id} className="transition hover:bg-slate-50/80">
                  <td className="py-3 pr-3 align-top">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-navy px-1.5 py-0.5 text-[10px] font-bold text-gold">
                        {x.gr_number || "GR"}
                      </span>
                      {x.roll_number && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          Roll {x.roll_number}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-semibold text-ink">{x.full_name}</p>
                    <p className="text-[11px] text-slate-500">
                      S/D of {x.father_name || "Guardian"} · PIN: <code>{x.portal_pin || "1234"}</code>
                    </p>
                  </td>

                  <td className="py-3 pr-3 align-top text-xs">
                    <p className="text-slate-700">B-Form: {x.b_form || "—"}</p>
                    <p className="text-slate-500">CNIC: {x.father_cnic || "—"}</p>
                    <p className="text-emerald-700 font-medium">WA: {x.whatsapp_number || "—"}</p>
                  </td>

                  <td className="py-3 pr-3 align-top">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-brand">
                      {x.classes?.name || "Unassigned"}
                    </span>
                    <ActionForm
                      action={linkAccounts}
                      successTitle="Portal profiles linked"
                      resetOnSuccess={false}
                      className="mt-2 flex flex-wrap items-center gap-1"
                    >
                      <input type="hidden" name="id" value={x.id} />
                      <select name="profile_id" defaultValue={x.profile_id ?? ""} className="inp !w-28 !py-1 !text-[11px]">
                        <option value="">Student</option>
                        {studentProfiles.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.full_name}
                          </option>
                        ))}
                      </select>
                      <select name="parent_profile_id" defaultValue={x.parent_profile_id ?? ""} className="inp !w-28 !py-1 !text-[11px]">
                        <option value="">Parent</option>
                        {parentProfiles.map((pp) => (
                          <option key={pp.id} value={pp.id}>
                            {pp.full_name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="btn-secondary !px-2 !py-1 !text-[11px]" title="Link portal profiles">
                        <LinkIcon className="h-3 w-3" />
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
                        Rs. {paid.toLocaleString()} / {total.toLocaleString()}
                      </span>
                      {pending > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                          <ShieldAlertIcon className="h-3 w-3" /> Due: Rs. {pending.toLocaleString()}
                        </span>
                      )}
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        <Link
                          href={`/challan/${x.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                        >
                          <PrinterIcon className="h-3 w-3" /> 3-Copy Challan
                        </Link>
                        <Link
                          href={`/receipts/${x.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:underline"
                        >
                          Receipt
                        </Link>
                        {pending > 0 && phone && (
                          <a
                            href={`https://wa.me/${phone}?text=${reminderMsg}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <SmartphoneIcon className="h-3 w-3" /> WA Remind
                          </a>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 pr-3 align-top">
                    <div className="flex flex-col gap-1 text-[11px] font-semibold">
                      <Link href={`/certificates/${x.id}?type=slc`} className="inline-flex items-center gap-1 text-navy hover:text-brand hover:underline">
                        <FileTextIcon className="h-3 w-3" /> SLC
                      </Link>
                      <Link href={`/certificates/${x.id}?type=bonafide`} className="inline-flex items-center gap-1 text-navy hover:text-brand hover:underline">
                        <FileTextIcon className="h-3 w-3" /> Bonafide
                      </Link>
                      <Link href={`/certificates/${x.id}?type=character`} className="inline-flex items-center gap-1 text-navy hover:text-brand hover:underline">
                        <FileTextIcon className="h-3 w-3" /> Character
                      </Link>
                    </div>
                  </td>

                  <td className="py-3 align-top">
                    <ActionForm action={pay} successTitle="Payment recorded" resetOnSuccess className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="id" value={x.id} />
                      <input name="amount" type="number" min="1" required placeholder="Rs." className="inp !w-20 !py-1 !text-xs" />
                      <select name="method" className="inp !w-28 !py-1 !text-xs" defaultValue="Bank Challan">
                        <option value="Bank Challan">Bank Challan</option>
                        <option value="JazzCash">JazzCash</option>
                        <option value="Easypaisa">Easypaisa</option>
                        <option value="Raast">Raast</option>
                        <option value="Cash">Cash</option>
                      </select>
                      <input name="reference_no" placeholder="TID / Ref #" className="inp !w-24 !py-1 !text-xs" />
                      <button className="btn !rounded-full !px-3 !py-1 !text-xs">Add</button>
                    </ActionForm>
                  </td>
                </tr>
              );
            })}
            {!filteredStudents.length && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                  No students matched your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
