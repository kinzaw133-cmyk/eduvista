import { NextResponse } from "next/server";
import { createMockServerClient } from "@/lib/supabase/mock-server";
import {
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  DEMO_STUDENT_ID_COOKIE,
} from "@/lib/supabase/config";

function digitsOnly(val?: string | null): string {
  return String(val ?? "").replace(/\D/g, "");
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const identifier = String(body?.identifier ?? "").trim().toLowerCase();
  const secret = String(body?.secret ?? "").trim();
  const portalRole = body?.portalRole === "parent" ? "parent" : "student";

  if (!identifier || !secret) {
    return NextResponse.json(
      { error: "Please enter GR / Roll Number and Phone or 4-digit PIN." },
      { status: 400 }
    );
  }

  const s = await createMockServerClient();
  const { data: students } = await s.from("students").select("*");
  const rows = Array.isArray(students) ? students : [];

  const matched = rows.find((stu) => {
    const gr = String(stu.gr_number ?? "").trim().toLowerCase();
    const roll = String(stu.roll_number ?? "").trim().toLowerCase();
    const idMatch = gr === identifier || roll === identifier || gr.replace(/^gr-/, "") === identifier;
    if (!idMatch) return false;

    const pin = String(stu.portal_pin ?? "1234").trim();
    const phoneDigits = digitsOnly(stu.whatsapp_number);
    const secretDigits = digitsOnly(secret);

    const pinOk = secret === pin;
    const phoneOk =
      secretDigits.length >= 7 &&
      phoneDigits.length >= 7 &&
      (phoneDigits === secretDigits || phoneDigits.slice(-10) === secretDigits.slice(-10));

    return pinOk || phoneOk;
  });

  if (!matched) {
    return NextResponse.json(
      { error: "No student matched that GR/Roll Number and Phone/PIN. (Sample: GR-1001, PIN 1234)" },
      { status: 401 }
    );
  }

  const displayName =
    portalRole === "parent"
      ? `${matched.father_name || "Parent"} (${matched.full_name})`
      : matched.full_name;

  const res = NextResponse.json({
    ok: true,
    student: {
      id: matched.id,
      full_name: matched.full_name,
      gr_number: matched.gr_number,
      role: portalRole,
    },
  });

  const maxAge = 60 * 60 * 24 * 7;
  res.cookies.set(DEMO_ROLE_COOKIE, portalRole, { path: "/", maxAge, sameSite: "lax" });
  res.cookies.set(DEMO_NAME_COOKIE, displayName, { path: "/", maxAge, sameSite: "lax" });
  res.cookies.set(DEMO_STUDENT_ID_COOKIE, matched.id, { path: "/", maxAge, sameSite: "lax" });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEMO_ROLE_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
  res.cookies.set(DEMO_NAME_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
  res.cookies.set(DEMO_STUDENT_ID_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
  return res;
}
