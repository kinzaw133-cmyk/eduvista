import { NextResponse } from "next/server";
import { getActivePortal } from "@/lib/auth";
import { generateChatbotReply, getChatbotSuggestions } from "@/lib/chatbot";

export async function POST(req: Request) {
  const { s, p } = await getActivePortal();

  const body = await req.json().catch(() => null);
  const message = String(body?.message ?? "").trim();
  if (!message) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const reply = await generateChatbotReply({
    query: message,
    userId: p.id,
    userName: p.full_name,
    role: p.role,
    supabaseClient: s,
  });

  return NextResponse.json({
    reply,
    suggestions: getChatbotSuggestions(p.role),
    user: { id: p.id, name: p.full_name, role: p.role },
  });
}

export async function GET() {
  const { p } = await getActivePortal();

  return NextResponse.json({
    suggestions: getChatbotSuggestions(p.role),
    user: { id: p.id, name: p.full_name, role: p.role },
  });
}
