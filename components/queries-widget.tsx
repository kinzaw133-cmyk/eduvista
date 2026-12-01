"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BotIcon, CloseIcon, MaximizeIcon, SendIcon, SparklesIcon } from "@/components/icons";
import type { ChatbotSuggestion } from "@/lib/chatbot";
import { askChatbot, createQuery, fetchChatbotInit } from "@/lib/queries-api";
import { alertError, toastSuccess } from "@/lib/swal";

interface ChatBubble {
  id: string;
  from: "user" | "bot";
  text: string;
}

export function QueriesWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: "welcome",
      from: "bot",
      text: "Hi! I'm the EduVista Assistant. Ask me about fees, attendance, Zoom links, assignments, results, or timetables.",
    },
  ]);
  const [suggestions, setSuggestions] = useState<ChatbotSuggestion[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [lastQuestion, setLastQuestion] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || suggestions.length > 0) return;
    fetchChatbotInit()
      .then((res) => {
        if (res.suggestions) setSuggestions(res.suggestions);
        if (res.user) {
          setMessages((prev) =>
            prev.length === 1 && prev[0].id === "welcome"
              ? [
                  {
                    id: "welcome",
                    from: "bot",
                    text: `Hi ${res.user?.name}! Ask me about fees, attendance, Zoom links, assignments, results, or timetables.`,
                  },
                ]
              : prev
          );
        }
      })
      .catch(() => {});
  }, [open, suggestions.length]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  if (pathname === "/queries") return null;

  async function sendQuestion(question: string) {
    const clean = question.trim();
    if (!clean || typing) return;

    setInput("");
    setLastQuestion(clean);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, from: "user", text: clean }]);
    setTyping(true);

    try {
      const res = await askChatbot(clean);
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, from: "bot", text: res.reply ?? "How else can I help?" },
      ]);
    } catch (err) {
      await alertError("Chatbot error", err instanceof Error ? err.message : "Could not reply right now.");
    } finally {
      setTyping(false);
    }
  }

  async function escalateToStaff() {
    if (!lastQuestion || typing) return;
    setTyping(true);
    try {
      await createQuery({
        subject: lastQuestion.slice(0, 60),
        category: "General",
        message: lastQuestion,
      });
      await toastSuccess("Sent to staff", "Opened a query ticket in Queries Chat.");
    } catch (err) {
      await alertError("Could not create ticket", err instanceof Error ? err.message : "Try again.");
    } finally {
      setTyping(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 print:hidden">
      {open && (
        <div className="mb-3 flex h-[470px] w-[345px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_20px_55px_rgba(11,31,68,0.24)] sm:w-[385px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0B1F44] to-[#2563EB] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-gold">
                <BotIcon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold">EduVista Chatbot</p>
                <p className="flex items-center gap-1 text-[10px] text-blue-100/85">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Instant school assistant
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                href="/queries"
                onClick={() => setOpen(false)}
                className="grid h-7 w-7 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                title="Open Queries Chat"
              >
                <MaximizeIcon className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-7 w-7 place-items-center rounded-full bg-white/15 hover:bg-white/25"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.from === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.from === "user"
                      ? "rounded-br-sm bg-navy text-white"
                      : "rounded-bl-sm border border-slate-200/80 bg-slate-50 text-ink"
                  }`}
                >
                  {m.from === "bot" && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-bold text-brand">
                      <SparklesIcon className="h-3 w-3 text-gold" /> EduVista Bot
                    </span>
                  )}
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
            {typing && (
              <div className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-3 py-2 text-[11px] text-slate-500">
                <BotIcon className="h-3.5 w-3.5 text-brand" /> Thinking...
              </div>
            )}
          </div>

          {/* Suggestions + Escalate */}
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2">
            <div className="flex flex-wrap gap-1.5">
              {suggestions.slice(0, 4).map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => void sendQuestion(s.prompt)}
                  className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-navy ring-1 ring-slate-200 transition hover:bg-blue-50 hover:text-brand"
                >
                  {s.label}
                </button>
              ))}
              {lastQuestion && (
                <button
                  type="button"
                  onClick={() => void escalateToStaff()}
                  className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  Send to staff →
                </button>
              )}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex gap-2 border-t border-slate-100 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              required
              className="inp !py-2 !text-xs"
            />
            <button disabled={typing} className="btn !px-3 !py-2">
              <SendIcon className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0B1F44] to-[#2563EB] px-4 py-3 text-xs font-bold text-white shadow-[0_12px_30px_rgba(11,31,68,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110"
      >
        <BotIcon className="h-4 w-4 text-gold" />
        <span>EduVista Chatbot</span>
      </button>
    </div>
  );
}
