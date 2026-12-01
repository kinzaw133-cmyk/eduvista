import { NextResponse } from "next/server";
import { sb } from "@/lib/supabase/server";
import { generateChatbotReply } from "@/lib/chatbot";
import {
  createQueryThread,
  deleteQueryThread,
  getQueryForUserById,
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

function errorResponse(err: unknown) {
  return NextResponse.json(
    { error: err instanceof Error ? err.message : "Database request failed" },
    { status: 500 }
  );
}

export async function GET() {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
    return NextResponse.json({ threads, currentUser: { id: caller.id, name: caller.name, role: caller.role } });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  try {
    if (body.action === "create") {
      const subject = String(body.subject ?? "").trim();
      const category = String(body.category ?? "General").trim();
      const message = String(body.message ?? "").trim();
      if (!subject || !message) {
        return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
      }
      const created = await createQueryThread({
        supabaseClient: caller.s,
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
      const updated = await replyToQueryThread({
        supabaseClient: caller.s,
        threadId: created.id,
        userId: "eduvista-bot",
        userName: "EduVista Bot",
        role: "bot",
        text: botReply,
      });
      const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
      return NextResponse.json({ thread: updated ?? created, threads }, { status: 201 });
    }

    if (body.action === "bot") {
      const threadId = String(body.threadId ?? "").trim();
      const prompt = String(body.prompt ?? "").trim();
      if (!threadId) {
        return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });
      }
      const existing = await getQueryForUserById(caller.s, threadId, caller.id, caller.role);
      if (!existing) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      const latestUserMsg = prompt || existing.messages[existing.messages.length - 1]?.text || existing.subject;
      const botReply = await generateChatbotReply({
        query: `${existing.subject} ${existing.category} ${latestUserMsg}`,
        userId: caller.id,
        userName: caller.name,
        role: caller.role,
        supabaseClient: caller.s,
      });
      const thread = await replyToQueryThread({
        supabaseClient: caller.s,
        threadId,
        userId: "eduvista-bot",
        userName: "EduVista Bot",
        role: "bot",
        text: botReply,
      });
      const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
      return NextResponse.json({ thread, threads });
    }

    if (body.action === "reply") {
      const threadId = String(body.threadId ?? "").trim();
      const text = String(body.text ?? "").trim();
      if (!threadId || !text) {
        return NextResponse.json({ error: "Thread ID and message text are required." }, { status: 400 });
      }
      const thread = await replyToQueryThread({
        supabaseClient: caller.s,
        threadId,
        userId: caller.id,
        userName: caller.name,
        role: caller.role,
        text,
      });
      if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
      return NextResponse.json({ thread, threads });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const threadId = String(body?.threadId ?? "").trim();
  const status: QueryStatus = body?.status === "resolved" ? "resolved" : "open";
  if (!threadId) return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });

  try {
    const thread = await updateQueryStatus({
      supabaseClient: caller.s,
      threadId,
      status,
      userId: caller.id,
      role: caller.role,
    });
    if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
    return NextResponse.json({ thread, threads });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request) {
  const caller = await getCaller();
  if (!caller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const threadId = String(body?.threadId ?? "").trim();
  if (!threadId) return NextResponse.json({ error: "Thread ID is required." }, { status: 400 });

  try {
    const deleted = await deleteQueryThread({
      supabaseClient: caller.s,
      threadId,
      userId: caller.id,
      role: caller.role,
    });
    if (!deleted) return NextResponse.json({ error: "Not found or forbidden" }, { status: 404 });
    const threads = await listQueriesForUser(caller.s, caller.id, caller.role);
    return NextResponse.json({ threads });
  } catch (err) {
    return errorResponse(err);
  }
}
