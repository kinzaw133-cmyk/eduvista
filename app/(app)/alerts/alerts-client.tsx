"use client";

import { useMemo, useState } from "react";
import type { AppLanguage } from "@/lib/i18n";
import { alertError, toastSuccess } from "@/lib/swal";
import {
  CheckIcon,
  PhoneIcon,
  SendIcon,
  SmartphoneIcon,
} from "@/components/icons";

type AlertType = "absent" | "fee_due" | "exam_schedule" | "holiday_ptm";
type Channel = "whatsapp" | "sms";

interface StudentTarget {
  id: string;
  gr_number: string;
  full_name: string;
  father_name: string;
  whatsapp_number: string;
  class_name: string;
  fee_paid: number;
  fee_total: number;
  latest_attendance: string;
}

interface AlertLogRow {
  id: string;
  recipient_name: string;
  phone: string;
  channel: string;
  alert_type: string;
  language: string;
  message: string;
  status: string;
  created_at: string;
}

function formatMessage(
  type: AlertType,
  lang: AppLanguage,
  stu: StudentTarget,
  customNote: string
): string {
  const pending = Math.max(stu.fee_total - stu.fee_paid, 0);
  const gr = stu.gr_number || stu.id;

  if (lang === "ur") {
    switch (type) {
      case "absent":
        return `محترم والدین، آپ کا بچہ ${stu.full_name} (${gr}، ${stu.class_name}) آج اسکول سے غیر حاضر ہے۔ براہ کرم اطلاع دیں۔ ${customNote}`.trim();
      case "fee_due":
        return `محترم والدین، ${stu.full_name} (${gr}) کی Rs. ${pending.toLocaleString()} فیس واجب الادا ہے۔ براہ کرم بینک چالان / جاز کیش / ایزی پیسہ سے ادا کریں۔ ${customNote}`.trim();
      case "exam_schedule":
        return `محترم والدین، ${stu.class_name} کے امتحانات اور سندھ بورڈ پریکٹیکل شیڈول جاری ہو چکا ہے۔ ${stu.full_name} کا ایڈمٹ کارڈ پورٹل سے ڈاؤن لوڈ کریں۔ ${customNote}`.trim();
      case "holiday_ptm":
        return `محترم والدین، اسکول پی ٹی ایم / تعطیلات کا نوٹس: ${customNote || "بروز جمعہ دوپہر 2 بجے والدین-اساتذہ میٹنگ ہوگی۔"}`;
    }
  }

  if (lang === "sd") {
    switch (type) {
      case "absent":
        return `معزز والدين، توهان جو ٻار ${stu.full_name} (${gr}، ${stu.class_name}) اڄ اسڪول مان غير حاضر آهي. مهرباني ڪري اطلاع ڏيو. ${customNote}`.trim();
      case "fee_due":
        return `معزز والدين، شاگرد ${stu.full_name} (${gr}) جي Rs. ${pending.toLocaleString()} فيس باقي آهي. مهرباني ڪري بئنڪ چالان / جاز ڪيش / ايزي پيسا ذريعي جمع ڪرايو. ${customNote}`.trim();
      case "exam_schedule":
        return `معزز والدين، ${stu.class_name} جو امتحاني شيڊول جاري ٿي چڪو آهي. ${stu.full_name} جو ايڊمٽ ڪارڊ پورٽل مان حاصل ڪريو. ${customNote}`.trim();
      case "holiday_ptm":
        return `معزز والدين، اسڪول موڪل / پي ٽي ايم اطلاع: ${customNote || "هن جمعي تي منجهند 2 وڳي والدين-استاد گڏجاڻي ٿيندي."}`;
    }
  }

  switch (type) {
    case "absent":
      return `Dear Parent, ${stu.full_name} (${gr}, ${stu.class_name}) is marked ABSENT today. Please contact EduVista office if on leave. ${customNote}`.trim();
    case "fee_due":
      return `Dear Parent, fee balance of Rs. ${pending.toLocaleString()} is due for ${stu.full_name} (${gr}). Pay via Bank Challan, JazzCash, Easypaisa or Raast. ${customNote}`.trim();
    case "exam_schedule":
      return `Dear Parent, ${stu.class_name} exam & practical timetable is live. Download Admit Card for ${stu.full_name} (${gr}) from EduVista Portal. ${customNote}`.trim();
    case "holiday_ptm":
      return `Dear Parent, EduVista Notice: ${customNote || "Parent-Teacher Meeting (PTM) is scheduled this Friday at 2:00 PM."}`;
  }
}

function waDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) return `92${d.slice(1)}`;
  if (d.startsWith("92")) return d;
  return `92${d}`;
}

export function AlertsClient({
  students,
  initialLogs,
}: {
  students: StudentTarget[];
  initialLogs: AlertLogRow[];
}) {
  const [alertType, setAlertType] = useState<AlertType>("absent");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [language, setLanguage] = useState<AppLanguage>("ur");
  const [customNote, setCustomNote] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    students.filter((s) => s.latest_attendance === "absent").map((s) => s.id)
  );
  const [logs, setLogs] = useState<AlertLogRow[]>(initialLogs);
  const [busy, setBusy] = useState(false);

  function loadPreset(preset: "absentees" | "defaulters" | "all") {
    setSelectedIds(
      students
        .filter((s) => {
          if (preset === "absentees") return s.latest_attendance === "absent";
          if (preset === "defaulters") return s.fee_total > s.fee_paid;
          return true;
        })
        .map((s) => s.id)
    );
    if (preset === "absentees") setAlertType("absent");
    if (preset === "defaulters") setAlertType("fee_due");
  }

  function toggleStudent(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const selectedTargets = useMemo(
    () => students.filter((s) => selectedIds.includes(s.id)),
    [students, selectedIds]
  );

  const previewTarget = selectedTargets[0] ?? students[0];
  const previewMessage = previewTarget
    ? formatMessage(alertType, language, previewTarget, customNote)
    : "";

  async function dispatchBatch() {
    if (!selectedTargets.length || busy) return;
    setBusy(true);
    try {
      const items = selectedTargets.map((stu) => ({
        student_id: stu.id,
        recipient_name: `${stu.father_name} (${stu.full_name})`,
        phone: stu.whatsapp_number,
        channel,
        alert_type: alertType,
        language,
        message: formatMessage(alertType, language, stu, customNote),
      }));

      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to dispatch alerts");
      setLogs(data.logs ?? []);
      await toastSuccess("Alerts logged & ready", `Prepared ${data.sentCount} ${channel.toUpperCase()} parent alerts.`);
    } catch (err) {
      await alertError("Dispatch failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">WhatsApp &amp; SMS Parent Alert Center</h1>
          <p className="text-xs text-slate-500">
            Send Absent Alerts, Fee Due Reminders, Exam Schedules &amp; Holiday/PTM Notices in English, Urdu, or Sindhi directly to parents.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
          <SmartphoneIcon className="h-4 w-4" />
          {selectedTargets.length} parents selected
        </span>
      </div>

      {/* Alert Composer */}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">1. Alert Template &amp; Language</h2>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => loadPreset("absentees")} className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100">
                Load Absentees
              </button>
              <button type="button" onClick={() => loadPreset("defaulters")} className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100">
                Load Fee Defaulters
              </button>
              <button type="button" onClick={() => loadPreset("all")} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200">
                Select All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "absent" as const, label: "Absent Alert" },
              { id: "fee_due" as const, label: "Fee Due Reminder" },
              { id: "exam_schedule" as const, label: "Exam / BISE Schedule" },
              { id: "holiday_ptm" as const, label: "Holiday / PTM Notice" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAlertType(item.id)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  alertType === item.id ? "bg-navy text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Delivery Channel</label>
              <div className="mt-1 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {(["whatsapp", "sms"] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`rounded-lg py-1.5 uppercase transition ${
                      channel === ch ? "bg-emerald-600 text-white" : "text-slate-600"
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-500">Message Language</label>
              <div className="mt-1 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {[
                  { id: "en" as const, label: "EN" },
                  { id: "ur" as const, label: "اردو" },
                  { id: "sd" as const, label: "سنڌي" },
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLanguage(l.id)}
                    className={`rounded-lg py-1.5 transition ${
                      language === l.id ? "bg-brand text-white" : "text-slate-600"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-500">Optional Extra Note / Date</label>
            <input
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. PTM Friday 2:00 PM / Pay by 15 Dec"
              className="inp mt-1"
            />
          </div>

          {previewTarget && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-emerald-800">
                Live Preview ({previewTarget.full_name})
              </p>
              <p dir={language === "en" ? "ltr" : "rtl"} className="text-xs leading-relaxed text-ink">
                {previewMessage}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={busy || !selectedTargets.length}
            onClick={() => void dispatchBatch()}
            className="btn w-full"
          >
            <SendIcon className="h-4 w-4" />
            {busy ? "Logging & Preparing..." : `Dispatch & Log (${selectedTargets.length} Parents)`}
          </button>
        </div>

        {/* Target Parents Selector + One-Click WhatsApp/SMS Links */}
        <div className="card flex h-[470px] flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">2. Recipients &amp; Direct Send Links</h2>
            <span className="text-xs text-slate-400">{students.length} students</span>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto pr-1">
            {students.map((stu) => {
              const checked = selectedIds.includes(stu.id);
              const msg = encodeURIComponent(formatMessage(alertType, language, stu, customNote));
              const wa = waDigits(stu.whatsapp_number);
              const pending = Math.max(stu.fee_total - stu.fee_paid, 0);

              return (
                <div key={stu.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleStudent(stu.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${
                        checked ? "border-navy bg-navy text-white" : "border-slate-300 bg-white"
                      }`}
                    >
                      {checked && <CheckIcon className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink">
                        {stu.full_name}{" "}
                        <span className="font-normal text-slate-400">({stu.gr_number})</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {stu.class_name} · {stu.whatsapp_number || "No WhatsApp"}
                        {stu.latest_attendance === "absent" && (
                          <span className="ml-1.5 font-semibold text-rose-600">· Absent</span>
                        )}
                        {pending > 0 && (
                          <span className="ml-1.5 font-semibold text-amber-700">· Due Rs.{pending.toLocaleString()}</span>
                        )}
                      </p>
                    </div>
                  </button>

                  {wa && (
                    <div className="flex shrink-0 gap-1.5">
                      <a
                        href={`https://wa.me/${wa}?text=${msg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-700"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={`sms:${stu.whatsapp_number}?body=${msg}`}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-navy hover:bg-blue-50"
                      >
                        SMS
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alert History Log */}
      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <PhoneIcon className="h-4 w-4 text-brand" /> Recent Parent Alert Dispatch Log
          </h2>
          <span className="text-xs text-slate-400">{logs.length} records</span>
        </div>

        <div className="divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="flex flex-wrap items-start justify-between gap-3 py-2.5 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-ink">{log.recipient_name}</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    {log.channel}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-brand">
                    {log.language} · {log.alert_type}
                  </span>
                </div>
                <p dir={log.language === "en" ? "ltr" : "rtl"} className="text-slate-600">
                  {log.message}
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-400">
                <p className="font-semibold text-navy">{log.phone}</p>
                <p className="capitalize text-emerald-700">{log.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
