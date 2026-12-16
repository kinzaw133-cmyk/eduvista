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
  "Teacher Schedule",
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
      subject: "Grade 5 campus morning schedule & PTM",
      category: "Teacher Schedule",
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
          text: "Hello, which homeroom teacher takes Bilal's Grade 5 morning classes on campus?",
          createdAt: "Yesterday, 02:55 PM",
        },
        {
          id: "m-6",
          senderId: "demo-admin",
          senderName: "Demo Principal",
          senderRole: "admin",
          text: "Ma'am Sarah Ahmed (Overall Wing) takes Grade 5 Homeroom, and specialist teachers cover Science, Sindhi, and IT labs.",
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

function canAccessThread(thread: QueryThread, userId: string, role: string): boolean {
  if (role === "admin" || role === "teacher" || role === "bot") return true;
  return thread.authorId === userId;
}

export async function listQueriesForUser(
  _supabaseClient: any,
  userId: string,
  role: string
): Promise<QueryThread[]> {
  return getQueriesStore()
    .filter((t) => canAccessThread(t, userId, role))
    .map((t) => ({ ...t, messages: [...t.messages] }));
}

export async function getQueryForUserById(
  _supabaseClient: any,
  threadId: string,
  userId: string,
  role: string
): Promise<QueryThread | null> {
  const found = getQueriesStore().find((t) => t.id === threadId && canAccessThread(t, userId, role));
  return found ? { ...found, messages: [...found.messages] } : null;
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

export async function replyToQueryThread(input: {
  supabaseClient: any;
  threadId: string;
  userId: string;
  userName: string;
  role: string;
  text: string;
}): Promise<QueryThread | null> {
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

export async function updateQueryStatus(input: {
  supabaseClient: any;
  threadId: string;
  status: QueryStatus;
  userId: string;
  role: string;
}): Promise<QueryThread | null> {
  const store = getQueriesStore();
  const thread = store.find((t) => t.id === input.threadId);
  if (!thread || !canAccessThread(thread, input.userId, input.role)) return null;
  thread.status = input.status;
  thread.updatedAt = `Today, ${nowLabel()}`;
  return thread;
}

export async function deleteQueryThread(input: {
  supabaseClient: any;
  threadId: string;
  userId: string;
  role: string;
}): Promise<boolean> {
  const store = getQueriesStore();
  const idx = store.findIndex((t) => t.id === input.threadId);
  if (idx === -1) return false;
  const thread = store[idx];
  if (input.role !== "admin" && thread.authorId !== input.userId) return false;
  store.splice(idx, 1);
  return true;
}
