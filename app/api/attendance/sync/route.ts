import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";

export async function POST(req: Request) {
  const { s } = await requireRole("teacher", "admin");
  const body = await req.json().catch(() => null);
  const entries = Array.isArray(body?.entries) ? body.entries : [];

  if (!entries.length) {
    return NextResponse.json({ error: "No attendance entries supplied." }, { status: 400 });
  }

  let synced = 0;
  for (const item of entries) {
    const studentId = String(item?.student_id ?? "").trim();
    const status =
      item?.status === "absent" || item?.status === "late" ? item.status : "present";
    const date = String(item?.date ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
    if (!studentId) continue;

    await s
      .from("attendance")
      .upsert({ student_id: studentId, status, date }, { onConflict: "student_id,date" });
    synced += 1;
  }

  revalidatePath("/admin");
  revalidatePath("/admin/staff-compliance");
  revalidatePath("/teacher");
  revalidatePath("/teacher/attendance");
  revalidatePath("/student");

  return NextResponse.json({ ok: true, synced });
}
