import { NextRequest, NextResponse } from "next/server";
import { sb } from "@/lib/supabase/server";

const ALLOWED_ROLES = new Set(["admin", "teacher", "student", "parent"]);

export async function POST(req: NextRequest) {
  try {
    const supabase = await sb();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Only administrators can update role permissions." }, { status: 403 });
    }

    const body = await req.json();
    const role = String(body?.role ?? "");
    const rawGrants = body?.grants;
    const detail = typeof body?.detail === "string" ? body.detail.trim() : "";

    if (!ALLOWED_ROLES.has(role) || !rawGrants || typeof rawGrants !== "object" || Array.isArray(rawGrants)) {
      return NextResponse.json({ error: "Invalid role or permissions payload." }, { status: 400 });
    }

    const cleanGrants: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(rawGrants as Record<string, unknown>)) {
      cleanGrants[String(k)] = Boolean(v);
    }

    const { error: permErr } = await supabase
      .from("role_permissions")
      .upsert(
        {
          role,
          grants: cleanGrants,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "role" }
      );

    if (permErr) {
      return NextResponse.json({
        ok: true,
        persisted: false,
        warning: "Run updated supabase/schema.sql to persist permissions in Supabase.",
      });
    }

    if (detail) {
      await supabase.from("permission_audit_logs").insert({
        actor: profile?.full_name || "Principal",
        detail,
      });
    }

    return NextResponse.json({ ok: true, persisted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save permissions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
