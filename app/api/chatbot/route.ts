import { NextResponse } from "next/server";
import { sb } from "@/lib/supabase/server";
import { generateChatbotReply, getChatbotSuggestions } from "@/lib/chatbot";

export async function POST(req: Request) {
  const s = await sb();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const message = String(body?.message ?? "").trim();
  if (!message) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const { data: profile } = await s
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  const role = profile?.role || "student";
  const userName = profile?.full_name || user.email || "EduVista User";

  const reply = await generateChatbotReply({
    query: message,
    userId: user.id,
    userName,
    role,
    supabaseClient: s,
  });

  return NextResponse.json({
    reply,
    suggestions: getChatbotSuggestions(role),
    user: { id: user.id, name: userName, role },
  });
}

export async function GET() {
  const s = await sb();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await s
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  const role = profile?.role || "student";
  const userName = profile?.full_name || user.email || "EduVista User";

  return NextResponse.json({
    suggestions: getChatbotSuggestions(role),
    user: { id: user.id, name: userName, role },
  });
}
