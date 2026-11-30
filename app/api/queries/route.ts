import { NextResponse } from "next/server";
import { sb } from "@/lib/supabase/server";
import { generateChatbotReply } from "@/lib/chatbot";
import {
  createQueryThread,
  deleteQueryThread,
  listQueriesForUser,
  replyToQueryThread,
  updateQueryStatus,
  type QueryStatus,
} from "@/lib/queries-store";

async function getCaller() {
  const s = await sb();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user) return null;

  const { data: profile } = await s
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return {
    s,
    id: user.id,
    name: profile?.full_name || user.email || "EduVista User",
    role: profile?.role || "student",
  };
}

export async function GET() {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const threads = listQueriesForUser(caller.id, caller.role);
  return NextResponse.json({ threads, currentUser: { id: caller.id, name: caller.name, role: caller.role } });
}

export async function POST(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  if (body.action === "create") {
    const subject = String(body.subject ?? "").trim();
    const category = String(body.category ?? "General").trim();
    const message = String(body.message ?? "").trim();
    if (!subject || !message) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }
    const thread = createQueryThread({
      userId: caller.id,
      userName: caller.name,
      role: caller.role,
      subject,
      category,
      message,
    });
    const botReply = await generateChatbotReply({
      query: `${subject} ${category} ${message}`,
      userId: caller.id,
      userName: caller.name,
      role: caller.role,
      supabaseClient: caller.s,
    });
    replyToQueryThread({
      threadId: thread.id,
      userId: "eduvista-bot",
      userName: "EduVista Bot",
      role: "bot",
      text: botReply,
    });
    return NextResponse.json({ thread, threads: listQueriesForUser(caller.id, caller.role) }, { status: 201 });
  }

  if (body.action === "bot") {
    const threadId = String(body.threadId ?? "").trim();
    const prompt = String(body.prompt ?? "").trim();
    if (!threadId) {
      return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });
    }
    const existing = listQueriesForUser(caller.id, caller.role).find((t) => t.id === threadId);
    if (!existing) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    const latestUserMsg = prompt || existing.messages[existing.messages.length - 1]?.text || existing.subject;
    const botReply = await generateChatbotReply({
      query: `${existing.subject} ${existing.category} ${latestUserMsg}`,
      userId: caller.id,
      userName: caller.name,
      role: caller.role,
      supabaseClient: caller.s,
    });
    const thread = replyToQueryThread({
      threadId,
      userId: "eduvista-bot",
      userName: "EduVista Bot",
      role: "bot",
      text: botReply,
    });
    return NextResponse.json({ thread, threads: listQueriesForUser(caller.id, caller.role) });
  }

  if (body.action === "reply") {
    const threadId = String(body.threadId ?? "").trim();
    const text = String(body.text ?? "").trim();
    if (!threadId || !text) {
      return NextResponse.json({ error: "Thread ID and message text are required." }, { status: 400 });
    }
    const thread = replyToQueryThread({
      threadId,
      userId: caller.id,
      userName: caller.name,
      role: caller.role,
      text,
    });
    if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    return NextResponse.json({ thread, threads: listQueriesForUser(caller.id, caller.role) });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const threadId = String(body?.threadId ?? "").trim();
  const status: QueryStatus = body?.status === "resolved" ? "resolved" : "open";
  if (!threadId) return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });

  const thread = updateQueryStatus({ threadId, status, userId: caller.id, role: caller.role });
  if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });

  return NextResponse.json({ thread, threads: listQueriesForUser(caller.id, caller.role) });
}

export async function DELETE(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const threadId = String(body?.threadId ?? "").trim();
  if (!threadId) return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });

  const deleted = deleteQueryThread({ threadId, userId: caller.id, role: caller.role });
  if (!deleted) return NextResponse.json({ error: "Not found or forbidden" }, { status: 404 });

  return NextResponse.json({ threads: listQueriesForUser(caller.id, caller.role) });
}
