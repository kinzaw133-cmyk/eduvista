"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BotIcon,
  CircleCheckIcon,
  ClockIcon,
  MessageSquareIcon,
  PlusIcon,
  RefreshIcon,
  SendIcon,
  TrashIcon,
} from "@/components/icons";
import { askBotInThread, createQuery, fetchQueries, removeQuery, replyQuery, setQueryStatus } from "@/lib/queries-api";
import { QUERY_CATEGORIES, type QueryThread } from "@/lib/queries-store";
import { sbBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { alertError, confirmPopup, toastSuccess } from "@/lib/swal";

const ROLE_BADGE: Record<string, string> = {
  admin: "bg-navy text-white",
  teacher: "bg-blue-100 text-brand",
  student: "bg-amber-100 text-amber-800",
  parent: "bg-emerald-100 text-emerald-800",
  bot: "bg-brand text-white",
};

const QUICK_STAFF_REPLIES = [
  "Thank you — reviewing your request now.",
  "Updated! Please refresh your dashboard.",
  "Resolved. Let us know if you need anything else.",
];

export function QueriesClient({
  initialThreads,
  currentUser,
}: {
  initialThreads: QueryThread[];
  currentUser: { id: string; name: string; role: string };
}) {
  const [threads, setThreads] = useState<QueryThread[]>(initialThreads);
  const [selectedId, setSelectedId] = useState<string>(initialThreads[0]?.id ?? "");
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("all");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(initialThreads.length === 0);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>(QUERY_CATEGORIES[0]);
  const [newMsg, setNewMsg] = useState("");
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const realtimeEnabled = isSupabaseConfigured();

  const refreshThreads = useCallback(async (showToast = false) => {
    setRefreshing(true);
    try {
      const res = await fetchQueries();
      setThreads(res.threads);
      if (showToast) {
        await toastSuccess("Inbox synced");
      }
    } catch {
      // Ignore transient background refresh issues
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!realtimeEnabled) return;
    const client = sbBrowser() as any;
    if (typeof client?.channel !== "function") return;

    const channel = client
      .channel("eduvista-queries-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "queries" }, () => {
        void refreshThreads(false);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "query_messages" }, () => {
        void refreshThreads(false);
      })
      .subscribe();

    return () => {
      if (typeof client.removeChannel === "function") {
        client.removeChannel(channel);
      }
    };
  }, [realtimeEnabled, refreshThreads]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter !== "all" && t.status !== filter) return false;
      if (!q) return true;
      return (
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.authorName.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [threads, filter, search]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedId) ?? filteredThreads[0] ?? null,
    [threads, selectedId, filteredThreads]
  );

  const openCount = threads.filter((t) => t.status === "open").length;
  const isStaff = currentUser.role === "admin" || currentUser.role === "teacher";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !newMsg.trim() || busy) return;
    setBusy(true);
    try {
      const res = await createQuery({ subject, category, message: newMsg });
      setThreads(res.threads);
      if (res.thread) setSelectedId(res.thread.id);
      setSubject("");
      setNewMsg("");
      setShowNew(false);
      await toastSuccess("Query submitted", "We have opened your chat thread.");
    } catch (err) {
      await alertError("Could not send query", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThread || !replyText.trim() || busy) return;
    setBusy(true);
    try {
      const res = await replyQuery(activeThread.id, replyText);
      setThreads(res.threads);
      setReplyText("");
      await toastSuccess("Reply sent");
    } catch (err) {
      await alertError("Reply failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(thread: QueryThread) {
    if (busy) return;
    const nextStatus = thread.status === "open" ? "resolved" : "open";
    setBusy(true);
    try {
      const res = await setQueryStatus(thread.id, nextStatus);
      setThreads(res.threads);
      await toastSuccess(nextStatus === "resolved" ? "Marked resolved" : "Thread reopened");
    } catch (err) {
      await alertError("Update failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAskBot(thread: QueryThread) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await askBotInThread(thread.id, replyText.trim() || undefined);
      setThreads(res.threads);
      if (replyText.trim()) setReplyText("");
      await toastSuccess("EduVista Bot replied");
    } catch (err) {
      await alertError("Bot reply failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(thread: QueryThread) {
    const ok = await confirmPopup({
      title: "Delete query thread?",
      text: `Remove "${thread.subject}" permanently?`,
      confirmText: "Yes, delete",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await removeQuery(thread.id);
      setThreads(res.threads);
      setSelectedId(res.threads[0]?.id ?? "");
      await toastSuccess("Query removed");
    } catch (err) {
      await alertError("Delete failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Queries & Support Chat</h1>
          <p className="text-xs text-slate-500">
            {isStaff
              ? "Respond to student, parent, and faculty questions in real time."
              : "Ask questions about fees, Zoom links, attendance, or assignments."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-bento ring-1 ring-slate-200/70">
            <ClockIcon className="h-4 w-4 text-gold" />
            {openCount} open {openCount === 1 ? "query" : "queries"}
          </span>
          {realtimeEnabled && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Live sync
            </span>
          )}
          <button
            type="button"
            onClick={() => void refreshThreads(true)}
            disabled={refreshing}
            className="btn-secondary !py-2 !text-xs"
            title="Refresh queries"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button type="button" onClick={() => setShowNew((v) => !v)} className="btn">
            <PlusIcon className="h-4 w-4" /> New query
          </button>
        </div>
      </div>

      {showNew && (
        <form onSubmit={handleCreate} className="card space-y-3 border-blue-200/80">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Start a new query</h2>
            {threads.length > 0 && (
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="text-xs font-semibold text-slate-400 hover:text-ink"
              >
                Close
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === cat ? "bg-navy text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_1.6fr_auto]">
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              placeholder="Query subject (e.g. Fee receipt)"
              className="inp"
            />
            <input
              value={newMsg}
              onChange={(e) => setNewMsg(e.target.value)}
              required
              placeholder="Write your question..."
              className="inp"
            />
            <button disabled={busy} className="btn">
              <SendIcon className="h-4 w-4" /> Send
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        {/* Thread List */}
        <div className="card flex h-[560px] flex-col gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search queries..."
            className="inp"
          />
          <div className="flex gap-1.5">
            {(["all", "open", "resolved"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold capitalize transition ${
                  filter === tab ? "bg-navy text-white" : "bg-slate-100 text-slate-500 hover:text-ink"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredThreads.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">No matching queries.</p>
            )}
            {filteredThreads.map((t) => {
              const selected = activeThread?.id === t.id;
              const last = t.messages[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-2xl p-3.5 text-left transition-all duration-200 ${
                    selected
                      ? "bg-gradient-to-r from-[#0B1F44] to-[#1D4ED8] text-white shadow-glow"
                      : "border border-slate-100 bg-slate-50/80 text-ink hover:border-blue-200 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        selected ? "bg-white/15 text-gold" : "bg-blue-50 text-brand"
                      }`}
                    >
                      {t.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        t.status === "resolved"
                          ? selected
                            ? "bg-emerald-400/25 text-emerald-100"
                            : "bg-emerald-50 text-emerald-700"
                          : selected
                            ? "bg-amber-400/25 text-amber-100"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs font-bold">{t.subject}</p>
                  <p className={`mt-1 truncate text-[11px] ${selected ? "text-blue-100/80" : "text-slate-500"}`}>
                    {last?.text ?? ""}
                  </p>
                  <div className={`mt-2 flex items-center justify-between text-[10px] ${selected ? "text-blue-100/70" : "text-slate-400"}`}>
                    <span>
                      {t.authorName} · {t.authorRole}
                    </span>
                    <span>{t.updatedAt}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Conversation */}
        <div className="card flex h-[560px] flex-col justify-between">
          {!activeThread ? (
            <div className="grid flex-1 place-items-center text-center">
              <div className="space-y-2">
                <MessageSquareIcon className="mx-auto h-8 w-8 text-slate-300" />
                <p className="text-sm font-semibold text-ink">Select a query to view messages</p>
                <p className="text-xs text-slate-400">Or click &ldquo;New query&rdquo; above to start a conversation.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                      {activeThread.category}
                    </span>
                    <span className="text-xs text-slate-400">
                      by <strong className="text-ink">{activeThread.authorName}</strong> ({activeThread.authorRole})
                    </span>
                  </div>
                  <h2 className="mt-1 truncate text-base font-bold text-ink">{activeThread.subject}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(activeThread)}
                    disabled={busy}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      activeThread.status === "resolved"
                        ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                    }`}
                  >
                    <CircleCheckIcon className="h-3.5 w-3.5" />
                    {activeThread.status === "resolved" ? "Reopen" : "Mark resolved"}
                  </button>

                  {(currentUser.role === "admin" || activeThread.authorId === currentUser.id) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(activeThread)}
                      disabled={busy}
                      className="grid h-8 w-8 place-items-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white"
                      title="Delete query"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="my-4 flex-1 space-y-3 overflow-y-auto pr-1">
                {activeThread.messages.map((m) => {
                  const mine = m.senderId === currentUser.id;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          mine
                            ? "rounded-br-sm bg-gradient-to-r from-[#0B1F44] to-[#2563EB] text-white"
                            : "rounded-bl-sm border border-slate-200/80 bg-slate-50 text-ink"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[11px]">
                          <span className="font-bold">{m.senderName}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                              mine ? "bg-white/20 text-white" : ROLE_BADGE[m.senderRole] ?? "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {m.senderRole}
                          </span>
                        </div>
                        <p className="leading-relaxed">{m.text}</p>
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-slate-400">{m.createdAt}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                {isStaff && (
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_STAFF_REPLIES.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => setReplyText(qr)}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-blue-50 hover:text-brand"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleReply} className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply or prompt for EduVista Bot..."
                    className="inp"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => void handleAskBot(activeThread)}
                    disabled={busy}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-brand ring-1 ring-blue-200 transition hover:bg-brand hover:text-white"
                    title="Get an instant EduVista Bot reply"
                  >
                    <BotIcon className="h-4 w-4" /> Ask Bot
                  </button>
                  <button disabled={busy} className="btn shrink-0">
                    <SendIcon className="h-4 w-4" /> Send
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
