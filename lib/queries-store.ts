import { isSupabaseConfigured } from "./supabase/config";

export type QueryStatus = "open" | "resolved";

export interface QueryMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  createdAt: string;
}

export interface QueryThread {
  id: string;
  subject: string;
  category: string;
  status: QueryStatus;
  authorId: string;
  authorName: string;
  authorRole: string;
  updatedAt: string;
  messages: QueryMessage[];
}

export const QUERY_CATEGORIES = [
  "Fee Inquiry",
  "Zoom Link",
  "Attendance",
  "Assignment Help",
  "Timetable",
  "General",
] as const;

function createInitialQueries(): QueryThread[] {
  return [
    {
      id: "q-1",
      subject: "Term 2 fee installment due date",
      category: "Fee Inquiry",
      status: "open",
      authorId: "demo-student",
      authorName: "Amina Khan",
      authorRole: "student",
      updatedAt: "Today, 10:15 AM",
      messages: [
        {
          id: "m-1",
          senderId: "demo-student",
          senderName: "Amina Khan",
          senderRole: "student",
          text: "Assalam-o-Alaikum, I submitted Rs. 20,000 for Grade 5 Term 2. When is the remaining Rs. 5,000 due?",
          createdAt: "Today, 10:05 AM",
        },
        {
          id: "m-2",
          senderId: "demo-admin",
          senderName: "Demo Principal",
          senderRole: "admin",
          text: "Wa Alaikum Assalam Amina! The remaining Rs. 5,000 is due by Dec 15. Your updated balance is visible on your dashboard.",
          createdAt: "Today, 10:15 AM",
        },
      ],
    },
    {
      id: "q-2",
      subject: "Fractions Worksheet #3 — Question 4 format",
      category: "Assignment Help",
      status: "open",
      authorId: "demo-student",
      authorName: "Amina Khan",
      authorRole: "student",
      updatedAt: "Today, 09:42 AM",
      messages: [
        {
          id: "m-3",
          senderId: "demo-student",
          senderName: "Amina Khan",
          senderRole: "student",
          text: "Ma'am Sarah, should we convert improper fractions into mixed numbers on question 4?",
          createdAt: "Today, 09:30 AM",
        },
        {
          id: "m-4",
          senderId: "demo-teacher",
          senderName: "Sarah Ahmed",
          senderRole: "teacher",
          text: "Yes Amina! Please write the simplified mixed number and show your division step clearly.",
          createdAt: "Today, 09:42 AM",
        },
      ],
    },
    {
      id: "q-3",
      subject: "Bilal Raza Grade 5 Science Zoom link",
      category: "Zoom Link",
      status: "resolved",
      authorId: "demo-parent",
      authorName: "Demo Parent",
      authorRole: "parent",
      updatedAt: "Yesterday, 03:20 PM",
      messages: [
        {
          id: "m-5",
          senderId: "demo-parent",
          senderName: "Demo Parent",
          senderRole: "parent",
          text: "Hello, does Bilal use the same Grade 5 Zoom link for Tuesday Science class?",
          createdAt: "Yesterday, 02:55 PM",
        },
        {
          id: "m-6",
          senderId: "demo-admin",
          senderName: "Demo Principal",
          senderRole: "admin",
          text: "Yes! All Grade 5 online sessions use the Join Zoom button on the Parent/Student dashboard.",
          createdAt: "Yesterday, 03:20 PM",
        },
      ],
    },
    {
      id: "q-4",
      subject: "Parent-teacher progress meeting slot",
      category: "General",
      status: "open",
      authorId: "demo-parent",
      authorName: "Demo Parent",
      authorRole: "parent",
      updatedAt: "Today, 11:10 AM",
      messages: [
        {
          id: "m-7",
          senderId: "demo-parent",
          senderName: "Demo Parent",
          senderRole: "parent",
          text: "Could we schedule a quick 10-minute review with Bilal's Science teacher this Friday?",
          createdAt: "Today, 11:10 AM",
        },
      ],
    },
    {
      id: "q-5",
      subject: "Grade 8 Tuesday lab timetable adjustment",
      category: "Timetable",
      status: "open",
      authorId: "demo-teacher",
      authorName: "Sarah Ahmed",
      authorRole: "teacher",
      updatedAt: "Yesterday, 05:00 PM",
      messages: [
        {
          id: "m-8",
          senderId: "demo-teacher",
          senderName: "Sarah Ahmed",
          senderRole: "teacher",
          text: "Hi Principal, can we shift Tuesday Grade 8 lab by 15 minutes so students have setup time?",
          createdAt: "Yesterday, 05:00 PM",
        },
      ],
    },
  ];
}

function getQueriesStore(): QueryThread[] {
  const g = globalThis as typeof globalThis & { __eduvistaQueriesStore?: QueryThread[] };
  if (!g.__eduvistaQueriesStore) {
    g.__eduvistaQueriesStore = createInitialQueries();
  }
  return g.__eduvistaQueriesStore;
}

function nowLabel(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function formatIsoTimestamp(iso?: string | null): string {
  if (!iso) return `Today, ${nowLabel()}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function canAccessThread(thread: QueryThread, userId: string, role: string): boolean {
  if (role === "admin" || role === "teacher" || role === "bot") return true;
  return thread.authorId === userId;
}

function mapSupabaseThread(row: any): QueryThread {
  const rawMessages = Array.isArray(row.query_messages) ? [...row.query_messages] : [];
  rawMessages.sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")));
  const firstHuman = rawMessages.find((m) => m.sender_role !== "bot") ?? rawMessages[0];

  return {
    id: String(row.id),
    subject: String(row.subject ?? ""),
    category: String(row.category ?? "General"),
    status: row.status === "resolved" ? "resolved" : "open",
    authorId: String(row.author_id ?? ""),
    authorName: String(row.author_name || firstHuman?.sender_name || "EduVista User"),
    authorRole: String(row.author_role || firstHuman?.sender_role || "student"),
    updatedAt: formatIsoTimestamp(row.updated_at),
    messages: rawMessages.map((m) => ({
      id: String(m.id),
      senderId: String(m.sender_id ?? "eduvista-bot"),
      senderName: String(m.sender_name ?? "EduVista User"),
      senderRole: String(m.sender_role ?? "student"),
      text: String(m.body ?? ""),
      createdAt: formatIsoTimestamp(m.created_at),
    })),
  };
}

const THREAD_SELECT =
  "id, subject, category, status, author_id, author_name, author_role, updated_at, query_messages(id, sender_id, sender_name, sender_role, body, created_at)";
const THREAD_SELECT_FALLBACK =
  "id, subject, category, status, author_id, updated_at, query_messages(id, sender_id, sender_name, sender_role, body, created_at)";

function isMissingAuthorCol(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === "42703" ||
    err.code === "PGRST204" ||
    /author_(name|role)/i.test(err.message ?? "")
  );
}

export async function listQueriesForUser(
  supabaseClient: any,
  userId: string,
  role: string
): Promise<QueryThread[]> {
  if (!isSupabaseConfigured()) {
    return getQueriesStore()
      .filter((t) => canAccessThread(t, userId, role))
      .map((t) => ({ ...t, messages: [...t.messages] }));
  }

  let { data, error } = await supabaseClient
    .from("queries")
    .select(THREAD_SELECT)
    .order("updated_at", { ascending: false });

  if (isMissingAuthorCol(error)) {
    ({ data, error } = await supabaseClient
      .from("queries")
      .select(THREAD_SELECT_FALLBACK)
      .order("updated_at", { ascending: false }));
  }

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapSupabaseThread);
}

export async function getQueryForUserById(
  supabaseClient: any,
  threadId: string,
  userId: string,
  role: string
): Promise<QueryThread | null> {
  if (!isSupabaseConfigured()) {
    const found = getQueriesStore().find((t) => t.id === threadId && canAccessThread(t, userId, role));
    return found ? { ...found, messages: [...found.messages] } : null;
  }

  let { data, error } = await supabaseClient
    .from("queries")
    .select(THREAD_SELECT)
    .eq("id", threadId)
    .maybeSingle();

  if (isMissingAuthorCol(error)) {
    ({ data, error } = await supabaseClient
      .from("queries")
      .select(THREAD_SELECT_FALLBACK)
      .eq("id", threadId)
      .maybeSingle());
  }

  if (error) throw new Error(error.message);
  return data ? mapSupabaseThread(data) : null;
}

export async function createQueryThread(input: {
  supabaseClient: any;
  userId: string;
  userName: string;
  role: string;
  subject: string;
  category: string;
  message: string;
}): Promise<QueryThread> {
  if (!isSupabaseConfigured()) {
    const time = `Today, ${nowLabel()}`;
    const thread: QueryThread = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      subject: input.subject.trim(),
      category: input.category.trim() || "General",
      status: "open",
      authorId: input.userId,
      authorName: input.userName,
      authorRole: input.role,
      updatedAt: time,
      messages: [
        {
          id: `m-${crypto.randomUUID().slice(0, 8)}`,
          senderId: input.userId,
          senderName: input.userName,
          senderRole: input.role,
          text: input.message.trim(),
          createdAt: time,
        },
      ],
    };
    getQueriesStore().unshift(thread);
    return thread;
  }

  let { data: created, error: qErr } = await input.supabaseClient
    .from("queries")
    .insert({
      subject: input.subject.trim(),
      category: input.category.trim() || "General",
      status: "open",
      author_id: input.userId,
      author_name: input.userName,
      author_role: input.role,
    })
    .select("id")
    .single();

  if (isMissingAuthorCol(qErr)) {
    ({ data: created, error: qErr } = await input.supabaseClient
      .from("queries")
      .insert({
        subject: input.subject.trim(),
        category: input.category.trim() || "General",
        status: "open",
        author_id: input.userId,
      })
      .select("id")
      .single());
  }

  if (qErr || !created) throw new Error(qErr?.message ?? "Failed to create query.");

  const { error: mErr } = await input.supabaseClient.from("query_messages").insert({
    thread_id: created.id,
    sender_id: input.userId,
    sender_name: input.userName,
    sender_role: input.role,
    body: input.message.trim(),
  });

  if (mErr) throw new Error(mErr.message);

  const thread = await getQueryForUserById(input.supabaseClient, created.id, input.userId, input.role);
  if (!thread) throw new Error("Created query could not be loaded.");
  return thread;
}

export async function replyToQueryThread(input: {
  supabaseClient: any;
  threadId: string;
  userId: string;
  userName: string;
  role: string;
  text: string;
}): Promise<QueryThread | null> {
  if (!isSupabaseConfigured()) {
    const store = getQueriesStore();
    const thread = store.find((t) => t.id === input.threadId);
    if (!thread || !canAccessThread(thread, input.userId, input.role)) return null;

    const time = `Today, ${nowLabel()}`;
    thread.messages.push({
      id: `m-${crypto.randomUUID().slice(0, 8)}`,
      senderId: input.userId,
      senderName: input.userName,
      senderRole: input.role,
      text: input.text.trim(),
      createdAt: time,
    });
    thread.updatedAt = time;
    return thread;
  }

  const isBot = input.role === "bot";
  const { error: mErr } = await input.supabaseClient.from("query_messages").insert({
    thread_id: input.threadId,
    sender_id: isBot ? null : input.userId,
    sender_name: input.userName,
    sender_role: input.role,
    body: input.text.trim(),
  });

  if (mErr) {
    if (mErr.code === "42501" || mErr.code === "23503") return null;
    throw new Error(mErr.message);
  }

  await input.supabaseClient
    .from("queries")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", input.threadId);

  return getQueryForUserById(input.supabaseClient, input.threadId, input.userId, input.role);
}

export async function updateQueryStatus(input: {
  supabaseClient: any;
  threadId: string;
  status: QueryStatus;
  userId: string;
  role: string;
}): Promise<QueryThread | null> {
  if (!isSupabaseConfigured()) {
    const store = getQueriesStore();
    const thread = store.find((t) => t.id === input.threadId);
    if (!thread || !canAccessThread(thread, input.userId, input.role)) return null;
    thread.status = input.status;
    thread.updatedAt = `Today, ${nowLabel()}`;
    return thread;
  }

  const { data, error } = await input.supabaseClient
    .from("queries")
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq("id", input.threadId)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return getQueryForUserById(input.supabaseClient, input.threadId, input.userId, input.role);
}

export async function deleteQueryThread(input: {
  supabaseClient: any;
  threadId: string;
  userId: string;
  role: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const store = getQueriesStore();
    const idx = store.findIndex((t) => t.id === input.threadId);
    if (idx === -1) return false;
    const thread = store[idx];
    if (input.role !== "admin" && thread.authorId !== input.userId) return false;
    store.splice(idx, 1);
    return true;
  }

  const { data, error } = await input.supabaseClient
    .from("queries")
    .delete()
    .eq("id", input.threadId)
    .select("id");

  if (error) throw new Error(error.message);
  return Boolean(data?.length);
}
