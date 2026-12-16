export interface ChatbotSuggestion {
  label: string;
  prompt: string;
}

const ROLE_SUGGESTIONS: Record<string, ChatbotSuggestion[]> = {
  student: [
    { label: "Fee status", prompt: "What is my fee status?" },
    { label: "Attendance %", prompt: "What is my attendance?" },
    { label: "Timetable", prompt: "What is my class timetable?" },
    { label: "Assignments", prompt: "Show my upcoming assignments" },
    { label: "Announcements", prompt: "Show latest school announcements" },
  ],
  parent: [
    { label: "Child fee balance", prompt: "What is the fee status?" },
    { label: "Attendance", prompt: "Show attendance summary" },
    { label: "Timetable", prompt: "What is the class timetable?" },
    { label: "Faculty list", prompt: "Who are the class teachers?" },
    { label: "Notices", prompt: "Any new announcements or PTM news?" },
  ],
  teacher: [
    { label: "My classes", prompt: "How many classes and students do we have?" },
    { label: "Assignments", prompt: "List active assignments" },
    { label: "Timetable", prompt: "Show weekly timetable" },
    { label: "Announcements", prompt: "Show recent faculty notices" },
  ],
  admin: [
    { label: "Fee summary", prompt: "Give me the school fee collection summary" },
    { label: "Faculty count", prompt: "List teachers and departments" },
    { label: "Attendance rate", prompt: "What is the overall attendance rate?" },
    { label: "Announcements", prompt: "Show recent school announcements" },
  ],
};

export function getChatbotSuggestions(role: string): ChatbotSuggestion[] {
  return ROLE_SUGGESTIONS[role] ?? ROLE_SUGGESTIONS.student;
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => new RegExp(`\\b${w}(?:s|es)?\\b`, "i").test(text));
}

/** Generates an instant, role- and data-aware answer using live Supabase/preview tables. */
export async function generateChatbotReply({
  query,
  userId,
  userName,
  role,
  supabaseClient,
}: {
  query: string;
  userId: string;
  userName: string;
  role: string;
  supabaseClient: any;
}): Promise<string> {
  const q = query.trim().toLowerCase();
  const isStudentLike = role === "student" || role === "parent";

  if (hasAny(q, ["hello", "hi", "hey", "salam", "assalam"])) {
    return `Assalam-o-Alaikum ${userName}! I am the EduVista Assistant. Ask me about fees, attendance, assignments, results, teachers, announcements, or timetables.`;
  }

  if (hasAny(q, ["sign out", "logout", "login", "switch role", "password", "portal", "gr", "pin"])) {
    return "EduVista supports Hybrid Access: open portals directly via the sidebar Switch Portal buttons, or sign in via /login using GR Number + Parent Phone/PIN (e.g. GR-1001 / 1234) or Staff Email (Supabase Auth).";
  }

  if (hasAny(q, ["announcement", "notice", "news", "holiday", "ptm", "circular", "event"])) {
    const { data: notices, error } = await supabaseClient
      .from("announcements")
      .select("title,body,audience,created_at")
      .order("created_at", { ascending: false })
      .limit(6);

    if (error) {
      return "You can view school circulars and PTMs on the Announcements page in the left sidebar.";
    }

    const filtered = (notices ?? []).filter((n: any) => {
      if (role === "admin") return true;
      if (role === "teacher") return n.audience === "all" || n.audience === "teachers";
      if (role === "parent") return n.audience === "all" || n.audience === "parents";
      return n.audience === "all" || n.audience === "students";
    });

    if (!filtered.length) {
      return "There are no active announcements for your portal right now. Check the Announcements page anytime.";
    }
    const list = filtered.slice(0, 3).map((n: any) => `${n.title}: ${n.body}`).join(" | ");
    return `Latest EduVista announcements (${filtered.length}): ${list}`;
  }

  // Student / Parent data-aware queries
  if (isStudentLike) {
    const { data: me } = await supabaseClient
      .from("students")
      .select("*, classes(name)")
      .or(`profile_id.eq.${userId},parent_profile_id.eq.${userId}`)
      .limit(1)
      .maybeSingle();

    if (!me) {
      return "Your account is not linked to a student profile yet. Please contact the Principal in Queries Chat so they can link your record.";
    }

    if (hasAny(q, ["fee", "fees", "paid", "pending", "balance", "challan", "installment", "paise"])) {
      const total = Number(me.fee_total ?? 0);
      const paid = Number(me.fee_paid ?? 0);
      const due = Math.max(total - paid, 0);
      return due === 0
        ? `${me.full_name} (${me.classes?.name ?? "Class"}) has cleared all fees: Rs. ${paid.toLocaleString()} / Rs. ${total.toLocaleString()} paid.`
        : `${me.full_name} (${me.classes?.name ?? "Class"}) has paid Rs. ${paid.toLocaleString()} out of Rs. ${total.toLocaleString()}. Remaining balance: Rs. ${due.toLocaleString()}.`;
    }

    if (hasAny(q, ["attendance", "present", "absent", "late", "hazri"])) {
      const { data: att } = await supabaseClient
        .from("attendance")
        .select("status,date")
        .eq("student_id", me.id)
        .order("date", { ascending: false });
      const rows = att ?? [];
      const present = rows.filter((a: any) => a.status === "present").length;
      const pct = rows.length ? Math.round((present / rows.length) * 100) : 0;
      const latest = rows[0] ? ` Latest entry (${rows[0].date}): ${rows[0].status}.` : "";
      return `${me.full_name}'s attendance is ${pct}% (${present} present out of ${rows.length} recorded days).${latest}`;
    }

    if (hasAny(q, ["teacher", "faculty", "ustad", "specialist"])) {
      const { data: teachers } = await supabaseClient.from("teachers").select("*").order("full_name");
      const rows = teachers ?? [];
      const preview = rows
        .slice(0, 5)
        .map((t: any) => `${t.full_name} (${t.specialization ?? t.department ?? "Faculty"})`)
        .join(", ");
      return rows.length
        ? `Campus faculty (${rows.length} teachers): ${preview}${rows.length > 5 ? `, and ${rows.length - 5} more` : ""}.`
        : "No teacher profiles have been added yet.";
    }

    if (hasAny(q, ["assignment", "homework", "task", "worksheet", "due"])) {
      const { data: asg } = await supabaseClient
        .from("assignments")
        .select("title,due_date")
        .eq("class_id", me.class_id)
        .order("due_date");
      const list = (asg ?? []).map((a: any) => `${a.title} (due ${a.due_date ?? "TBD"})`);
      return list.length
        ? `${me.classes?.name ?? "Your class"} has ${list.length} assignments: ${list.join("; ")}.`
        : "There are no pending assignments for your class right now.";
    }

    if (hasAny(q, ["result", "marks", "grade", "score", "exam"])) {
      const { data: res } = await supabaseClient.from("results").select("subject,marks,total").eq("student_id", me.id);
      const list = (res ?? []).map((r: any) => `${r.subject}: ${r.marks}/${r.total}`);
      return list.length
        ? `${me.full_name}'s latest marks — ${list.join(", ")}.`
        : "No exam results have been published for your profile yet.";
    }

    if (hasAny(q, ["timetable", "schedule", "time", "subject", "class"])) {
      const { data: tt } = await supabaseClient
        .from("timetable")
        .select("subject,day,start_time,teachers(full_name)")
        .eq("class_id", me.class_id)
        .order("day");
      const slots = (tt ?? []).map(
        (slot: any) => `${slot.day} ${slot.start_time}: ${slot.subject} (${slot.teachers?.full_name ?? "Faculty"})`
      );
      return slots.length
        ? `Weekly timetable for ${me.classes?.name ?? "your class"}: ${slots.join(" | ")}.`
        : `You are enrolled in ${me.classes?.name ?? "EduVista"}. No timetable slots are listed yet.`;
    }
  }

  // Staff (Admin / Teacher) data-aware queries
  if (hasAny(q, ["fee", "fees", "revenue", "paid", "pending", "collection", "balance"])) {
    const { data: st } = await supabaseClient.from("students").select("full_name,fee_total,fee_paid");
    const rows = st ?? [];
    const total = rows.reduce((sum: number, s: any) => sum + Number(s.fee_total ?? 0), 0);
    const paid = rows.reduce((sum: number, s: any) => sum + Number(s.fee_paid ?? 0), 0);
    const pending = Math.max(total - paid, 0);
    const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
    return `School Fee Summary: Rs. ${paid.toLocaleString()} collected out of Rs. ${total.toLocaleString()} (${pct}%). Pending balance: Rs. ${pending.toLocaleString()} across ${rows.length} students.`;
  }

  if (hasAny(q, ["teacher", "faculty", "staff", "department", "ustad"])) {
    const { data: teachers } = await supabaseClient.from("teachers").select("full_name,department").order("full_name");
    const rows = teachers ?? [];
    const preview = rows.slice(0, 5).map((t: any) => `${t.full_name} (${t.department ?? "General"})`).join(", ");
    return rows.length
      ? `There are ${rows.length} faculty members active: ${preview}${rows.length > 5 ? `, and ${rows.length - 5} more` : ""}.`
      : "No teachers have been added yet.";
  }

  if (hasAny(q, ["attendance", "present", "absent", "late", "hazri"])) {
    const { data: att } = await supabaseClient.from("attendance").select("status");
    const rows = att ?? [];
    const present = rows.filter((a: any) => a.status === "present").length;
    const pct = rows.length ? Math.round((present / rows.length) * 100) : 0;
    return `Campus Attendance Rate: ${pct}% (${present} present out of ${rows.length} recorded attendance entries).`;
  }

  if (hasAny(q, ["assignment", "homework", "task"])) {
    const { data: asg } = await supabaseClient.from("assignments").select("title,due_date,classes(name)").order("due_date");
    const rows = asg ?? [];
    const preview = rows.slice(0, 4).map((a: any) => `${a.title} [${a.classes?.name ?? "Class"}, due ${a.due_date ?? "TBD"}]`).join("; ");
    return rows.length
      ? `There are ${rows.length} active assignments. Upcoming: ${preview}.`
      : "No assignments are currently scheduled.";
  }

  if (hasAny(q, ["timetable", "schedule", "time"])) {
    const { data: tt } = await supabaseClient.from("timetable").select("subject,day,start_time,classes(name)").order("day");
    const rows = tt ?? [];
    const preview = rows.slice(0, 4).map((t: any) => `${t.day} ${t.start_time} ${t.classes?.name ?? ""} ${t.subject}`).join(" | ");
    return rows.length
      ? `There are ${rows.length} scheduled weekly periods. Sample: ${preview}.`
      : "No timetable entries have been scheduled yet.";
  }

  if (hasAny(q, ["class", "classes", "student", "students", "enroll"])) {
    const [{ data: cls }, { data: st }] = await Promise.all([
      supabaseClient.from("classes").select("name").order("name"),
      supabaseClient.from("students").select("id"),
    ]);
    const classNames = (cls ?? []).map((c: any) => c.name).join(", ");
    return `EduVista currently has ${(cls ?? []).length} classes (${classNames || "none"}) and ${(st ?? []).length} enrolled students. You can manage subjects and schedules under Classes & Subjects.`;
  }

  return `Thanks for asking, ${userName}! I can look up live fees, attendance, assignments, exam results, teachers, classes, or timetables. You can also submit a thread in Queries Chat for direct Principal/Teacher follow-up.`;
}
