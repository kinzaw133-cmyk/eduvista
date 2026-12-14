"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshIcon, WifiIcon, WifiOffIcon } from "@/components/icons";
import { alertError, toastSuccess } from "@/lib/swal";

export interface OfflineAttendanceStudent {
  id: string;
  gr_number?: string;
  full_name: string;
  status?: string;
}

interface QueuedEntry {
  student_id: string;
  student_name: string;
  status: "present" | "absent" | "late";
  date: string;
}

const QUEUE_KEY = "eduvista_offline_att_queue";
const ROSTER_CACHE_KEY = "eduvista_cached_roster";

const STATUS_BADGE: Record<string, string> = {
  present: "bg-emerald-50 text-emerald-700",
  late: "bg-amber-50 text-amber-700",
  absent: "bg-rose-50 text-rose-700",
};

export function OfflineAttendanceClient({
  classId,
  className,
  initialStudents,
  disabled,
}: {
  classId: string;
  className: string;
  initialStudents: OfflineAttendanceStudent[];
  disabled?: boolean;
}) {
  const [students, setStudents] = useState<OfflineAttendanceStudent[]>(initialStudents);
  const [isOnline, setIsOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [queue, setQueue] = useState<QueuedEntry[]>([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setStudents(initialStudents);
    try {
      const existingRaw = localStorage.getItem(ROSTER_CACHE_KEY);
      const map = existingRaw ? JSON.parse(existingRaw) : {};
      map[classId] = initialStudents;
      localStorage.setItem(ROSTER_CACHE_KEY, JSON.stringify(map));
    } catch {}
  }, [classId, initialStudents]);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      if (raw) setQueue(JSON.parse(raw));
    } catch {}

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const persistQueue = useCallback((nextQueue: QueuedEntry[]) => {
    setQueue(nextQueue);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(nextQueue));
    } catch {}
  }, []);

  const syncNow = useCallback(
    async (silent = false) => {
      if (!queue.length || syncing || !isOnline || simulateOffline) return;
      setSyncing(true);
      try {
        const res = await fetch("/api/attendance/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entries: queue }),
        });
        if (!res.ok) throw new Error("Sync failed");
        const data = await res.json();
        persistQueue([]);
        if (!silent) {
          await toastSuccess("Offline attendance synced", `Uploaded ${data.synced} queued entries.`);
        }
      } catch (err) {
        if (!silent) {
          await alertError("Sync paused", err instanceof Error ? err.message : "Network unavailable.");
        }
      } finally {
        setSyncing(false);
      }
    },
    [queue, syncing, isOnline, simulateOffline, persistQueue]
  );

  useEffect(() => {
    if (isOnline && !simulateOffline && queue.length > 0) {
      void syncNow(true);
    }
  }, [isOnline, simulateOffline, queue.length, syncNow]);

  const effectiveOnline = isOnline && !simulateOffline;

  async function markStudent(stu: OfflineAttendanceStudent, status: "present" | "absent" | "late") {
    if (disabled) return;
    const today = new Date().toISOString().slice(0, 10);

    setStudents((prev) =>
      prev.map((row) => (row.id === stu.id ? { ...row, status } : row))
    );

    const entry: QueuedEntry = {
      student_id: stu.id,
      student_name: stu.full_name,
      status,
      date: today,
    };

    if (!effectiveOnline) {
      const next = [...queue.filter((q) => !(q.student_id === stu.id && q.date === today)), entry];
      persistQueue(next);
      await toastSuccess("Saved offline", `${stu.full_name} queued (${next.length} pending sync).`);
      return;
    }

    try {
      const res = await fetch("/api/attendance/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: [entry] }),
      });
      if (!res.ok) throw new Error("Network error");
      await toastSuccess("Attendance saved", `${stu.full_name} marked ${status}.`);
    } catch {
      const next = [...queue.filter((q) => !(q.student_id === stu.id && q.date === today)), entry];
      persistQueue(next);
      await toastSuccess("Queued offline", `Connection lost — saved ${stu.full_name} locally.`);
    }
  }

  return (
    <div className="space-y-3">
      {/* PWA & Offline Auto-Sync Status Banner */}
      <div
        className={`card flex flex-wrap items-center justify-between gap-3 ${
          effectiveOnline
            ? "border-emerald-200 bg-emerald-50/40"
            : "border-amber-300 bg-amber-50/70"
        }`}
      >
        <div className="flex items-center gap-2.5">
          {effectiveOnline ? (
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <WifiIcon className="h-4 w-4" />
            </span>
          ) : (
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-200 text-amber-900">
              <WifiOffIcon className="h-4 w-4" />
            </span>
          )}
          <div>
            <p className="text-xs font-bold text-ink">
              {effectiveOnline
                ? `PWA Online · Instant Sync Active (${className})`
                : `Offline Mode Active · Attendance Queued Locally`}
            </p>
            <p className="text-[11px] text-slate-600">
              {queue.length > 0
                ? `${queue.length} offline record(s) queued — will auto-sync as soon as internet reconnects.`
                : "Marks automatically queue in device storage during load-shedding or weak data."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulateOffline((v) => !v)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              simulateOffline
                ? "bg-amber-600 text-white"
                : "bg-white text-navy ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {simulateOffline ? "Go Back Online" : "Simulate Offline"}
          </button>

          {queue.length > 0 && (
            <button
              type="button"
              disabled={!effectiveOnline || syncing}
              onClick={() => void syncNow(false)}
              className="btn !rounded-full !px-3.5 !py-1.5 !text-xs disabled:opacity-50"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              Sync Now ({queue.length})
            </button>
          )}
        </div>
      </div>

      {/* Interactive Roster */}
      <div className="card divide-y divide-slate-100">
        {students.map((stu) => {
          const isQueued = queue.some((q) => q.student_id === stu.id);
          return (
            <div key={stu.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                {stu.gr_number && (
                  <span className="rounded-md bg-navy px-1.5 py-0.5 text-[10px] font-bold text-gold">
                    {stu.gr_number}
                  </span>
                )}
                <span className="font-semibold text-ink">{stu.full_name}</span>
                {stu.status && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      STATUS_BADGE[stu.status] ?? "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {stu.status}
                  </span>
                )}
                {isQueued && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Offline Queued
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                {(["present", "absent", "late"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={disabled}
                    onClick={() => void markStudent(stu, v)}
                    className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold capitalize transition ${
                      stu.status === v
                        ? "border-navy bg-navy text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-navy hover:bg-navy hover:text-white"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {!students.length && <p className="py-4 text-sm text-slate-400">No students in this class.</p>}
      </div>
    </div>
  );
}
