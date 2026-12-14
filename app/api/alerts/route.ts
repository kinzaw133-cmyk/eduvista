import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import type { AppLanguage } from "@/lib/i18n";

export async function GET() {
  const { s } = await requireRole("admin", "teacher");
  const { data } = await s
    .from("alert_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ logs: data ?? [] });
}

function normalizeWaDigits(phone?: string | null): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) return `92${d.slice(1)}`;
  if (d.startsWith("92")) return d;
  return `92${d}`;
}

export async function POST(req: Request) {
  const { s } = await requireRole("admin", "teacher");
  const body = await req.json().catch(() => null);
  const items = Array.isArray(body?.items) ? body.items : [];

  if (!items.length) {
    return NextResponse.json({ error: "Select at least one student to send alert." }, { status: 400 });
  }

  const waToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const waPhoneId = process.env.WHATSAPP_PHONE_ID?.trim();

  const insertedRows: any[] = [];

  for (const item of items) {
    const channel = item.channel === "sms" ? "sms" : "whatsapp";
    const lang: AppLanguage = item.language === "ur" || item.language === "sd" ? item.language : "en";
    const phone = String(item.phone ?? "").trim();
    const message = String(item.message ?? "").trim();
    let status = "dispatched";

    if (channel === "whatsapp" && waToken && waPhoneId && phone) {
      const to = normalizeWaDigits(phone);
      try {
        const res = await fetch(`https://graph.facebook.com/v19.0/${waPhoneId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: message },
          }),
        });
        status = res.ok ? "api-delivered" : "queued-wa-link";
      } catch {
        status = "queued-wa-link";
      }
    }

    const { data } = await s
      .from("alert_logs")
      .insert({
        student_id: item.student_id || null,
        recipient_name: String(item.recipient_name ?? "Parent"),
        phone: phone || "—",
        channel,
        alert_type: String(item.alert_type ?? "general"),
        language: lang,
        message,
        status,
      })
      .select("*")
      .single();

    if (data) insertedRows.push(data);
  }

  const { data: logs } = await s
    .from("alert_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({
    ok: true,
    sentCount: insertedRows.length,
    logs: logs ?? insertedRows,
  });
}
