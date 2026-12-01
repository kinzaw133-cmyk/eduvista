import { cookies } from "next/headers";
import {
  DEMO_DEFAULT_NAMES,
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  normalizeDemoRole,
} from "./config";

type Row = Record<string, any>;

interface MockStore {
  classes: Row[];
  subjects: Row[];
  teachers: Row[];
  students: Row[];
  timetable: Row[];
  attendance: Row[];
  assignments: Row[];
  results: Row[];
}

function createSeedStore(): MockStore {
  return {
    classes: [
      { id: "cls-1", name: "Grade 5", zoom_link: "https://zoom.us/j/123456789" },
      { id: "cls-2", name: "Grade 6", zoom_link: "https://zoom.us/j/234567890" },
      { id: "cls-3", name: "Grade 7", zoom_link: "https://zoom.us/j/345678901" },
      { id: "cls-4", name: "Grade 8", zoom_link: "https://zoom.us/j/987654321" },
      { id: "cls-5", name: "Grade 9", zoom_link: "https://zoom.us/j/456789012" },
      { id: "cls-6", name: "Grade 10", zoom_link: "https://zoom.us/j/555123456" },
    ],
    subjects: [
      { id: "sub-1", class_id: "cls-1", name: "Mathematics" },
      { id: "sub-2", class_id: "cls-1", name: "Science" },
      { id: "sub-3", class_id: "cls-1", name: "English" },
      { id: "sub-4", class_id: "cls-2", name: "General Science" },
      { id: "sub-5", class_id: "cls-2", name: "History" },
      { id: "sub-6", class_id: "cls-2", name: "Mathematics" },
      { id: "sub-7", class_id: "cls-3", name: "Algebra" },
      { id: "sub-8", class_id: "cls-3", name: "Geography" },
      { id: "sub-9", class_id: "cls-4", name: "English Literature" },
      { id: "sub-10", class_id: "cls-4", name: "Computer Science" },
      { id: "sub-11", class_id: "cls-5", name: "Biology" },
      { id: "sub-12", class_id: "cls-5", name: "Mathematics" },
      { id: "sub-13", class_id: "cls-5", name: "Urdu" },
      { id: "sub-14", class_id: "cls-6", name: "Physics" },
      { id: "sub-15", class_id: "cls-6", name: "Chemistry" },
      { id: "sub-16", class_id: "cls-6", name: "Mathematics" },
    ],
    teachers: [
      { id: "tch-1", profile_id: null, full_name: "Sarah Ahmed", department: "Mathematics" },
      { id: "tch-2", profile_id: null, full_name: "Usman Tariq", department: "Science & Physics" },
      { id: "tch-3", profile_id: null, full_name: "Ayesha Siddiqui", department: "English" },
      { id: "tch-4", profile_id: null, full_name: "Hamza Raza", department: "Computer Science" },
      { id: "tch-5", profile_id: null, full_name: "Fatima Noor", department: "Chemistry" },
      { id: "tch-6", profile_id: null, full_name: "Bilal Qureshi", department: "History & Social" },
      { id: "tch-7", profile_id: null, full_name: "Kamran Siddiq", department: "Biology" },
      { id: "tch-8", profile_id: null, full_name: "Nadia Rehman", department: "Urdu & Islamiat" },
      { id: "tch-9", profile_id: null, full_name: "Tariq Mehmood", department: "Arts & Design" },
    ],
    students: [
      {
        id: "stu-1",
        profile_id: "demo-student",
        parent_profile_id: null,
        full_name: "Amina Khan",
        class_id: "cls-1",
        parent_email: "amina.parent@eduvista.local",
        fee_total: 25000,
        fee_paid: 20000,
      },
      {
        id: "stu-2",
        profile_id: null,
        parent_profile_id: "demo-parent",
        full_name: "Bilal Raza",
        class_id: "cls-1",
        parent_email: "parent@eduvista.local",
        fee_total: 25000,
        fee_paid: 25000,
      },
      {
        id: "stu-3",
        profile_id: null,
        full_name: "Rayyan Sheikh",
        class_id: "cls-2",
        parent_email: "rayyan.parent@eduvista.local",
        fee_total: 26000,
        fee_paid: 26000,
      },
      {
        id: "stu-4",
        profile_id: null,
        full_name: "Maha Farooq",
        class_id: "cls-2",
        parent_email: "maha.parent@eduvista.local",
        fee_total: 26000,
        fee_paid: 13000,
      },
      {
        id: "stu-5",
        profile_id: null,
        full_name: "Daniyal Mirza",
        class_id: "cls-3",
        parent_email: "daniyal.parent@eduvista.local",
        fee_total: 27000,
        fee_paid: 27000,
      },
      {
        id: "stu-6",
        profile_id: null,
        full_name: "Sana Javed",
        class_id: "cls-3",
        parent_email: "sana.parent@eduvista.local",
        fee_total: 27000,
        fee_paid: 18000,
      },
      {
        id: "stu-7",
        profile_id: null,
        full_name: "Hira Malik",
        class_id: "cls-4",
        parent_email: "hira.parent@eduvista.local",
        fee_total: 28000,
        fee_paid: 14000,
      },
      {
        id: "stu-8",
        profile_id: null,
        full_name: "Omar Hassan",
        class_id: "cls-4",
        parent_email: "omar.parent@eduvista.local",
        fee_total: 28000,
        fee_paid: 28000,
      },
      {
        id: "stu-9",
        profile_id: null,
        full_name: "Mariam Tariq",
        class_id: "cls-5",
        parent_email: "mariam.parent@eduvista.local",
        fee_total: 30000,
        fee_paid: 30000,
      },
      {
        id: "stu-10",
        profile_id: null,
        full_name: "Arsalan Yousaf",
        class_id: "cls-5",
        parent_email: "arsalan.parent@eduvista.local",
        fee_total: 30000,
        fee_paid: 15000,
      },
      {
        id: "stu-11",
        profile_id: null,
        full_name: "Zainab Ali",
        class_id: "cls-6",
        parent_email: "zainab.parent@eduvista.local",
        fee_total: 32000,
        fee_paid: 32000,
      },
      {
        id: "stu-12",
        profile_id: null,
        full_name: "Saad Mahmood",
        class_id: "cls-6",
        parent_email: "saad.parent@eduvista.local",
        fee_total: 32000,
        fee_paid: 22000,
      },
    ],
    timetable: [
      { id: "tt-1", teacher_id: "tch-1", class_id: "cls-1", subject: "Mathematics", day: "Mon", start_time: "08:30" },
      { id: "tt-2", teacher_id: "tch-2", class_id: "cls-1", subject: "Science", day: "Tue", start_time: "09:30" },
      { id: "tt-3", teacher_id: "tch-3", class_id: "cls-1", subject: "English", day: "Wed", start_time: "10:30" },
      { id: "tt-4", teacher_id: "tch-6", class_id: "cls-2", subject: "History", day: "Mon", start_time: "09:30" },
      { id: "tt-5", teacher_id: "tch-1", class_id: "cls-3", subject: "Algebra", day: "Thu", start_time: "11:00" },
      { id: "tt-6", teacher_id: "tch-4", class_id: "cls-4", subject: "Computer Science", day: "Tue", start_time: "10:30" },
      { id: "tt-7", teacher_id: "tch-7", class_id: "cls-5", subject: "Biology", day: "Wed", start_time: "08:30" },
      { id: "tt-8", teacher_id: "tch-8", class_id: "cls-5", subject: "Urdu", day: "Fri", start_time: "09:30" },
      { id: "tt-9", teacher_id: "tch-2", class_id: "cls-6", subject: "Physics", day: "Thu", start_time: "08:30" },
      { id: "tt-10", teacher_id: "tch-5", class_id: "cls-6", subject: "Chemistry", day: "Fri", start_time: "11:00" },
    ],
    attendance: [
      { id: "att-1", student_id: "stu-1", date: "2026-11-24", status: "present" },
      { id: "att-2", student_id: "stu-1", date: "2026-11-25", status: "present" },
      { id: "att-3", student_id: "stu-1", date: "2026-11-26", status: "late" },
      { id: "att-4", student_id: "stu-1", date: "2026-11-27", status: "present" },
      { id: "att-5", student_id: "stu-1", date: "2026-11-28", status: "present" },
      { id: "att-6", student_id: "stu-1", date: "2026-11-29", status: "present" },
      { id: "att-7", student_id: "stu-2", date: "2026-11-26", status: "present" },
      { id: "att-8", student_id: "stu-2", date: "2026-11-27", status: "present" },
      { id: "att-9", student_id: "stu-2", date: "2026-11-28", status: "present" },
      { id: "att-10", student_id: "stu-2", date: "2026-11-29", status: "present" },
      { id: "att-11", student_id: "stu-3", date: "2026-11-29", status: "present" },
      { id: "att-12", student_id: "stu-4", date: "2026-11-29", status: "absent" },
      { id: "att-13", student_id: "stu-5", date: "2026-11-29", status: "present" },
      { id: "att-14", student_id: "stu-6", date: "2026-11-29", status: "present" },
      { id: "att-15", student_id: "stu-7", date: "2026-11-29", status: "late" },
      { id: "att-16", student_id: "stu-8", date: "2026-11-29", status: "present" },
      { id: "att-17", student_id: "stu-9", date: "2026-11-29", status: "present" },
      { id: "att-18", student_id: "stu-10", date: "2026-11-29", status: "present" },
      { id: "att-19", student_id: "stu-11", date: "2026-11-29", status: "present" },
      { id: "att-20", student_id: "stu-12", date: "2026-11-29", status: "present" },
    ],
    assignments: [
      { id: "asg-1", class_id: "cls-1", title: "Fractions Worksheet #3", due_date: "2026-12-03", created_by: "demo-teacher" },
      { id: "asg-2", class_id: "cls-1", title: "Solar System Diagram & Notes", due_date: "2026-12-06", created_by: "demo-teacher" },
      { id: "asg-3", class_id: "cls-1", title: "Reading Comprehension: Space", due_date: "2026-12-09", created_by: "demo-teacher" },
      { id: "asg-4", class_id: "cls-2", title: "Indus Valley Civilization Summary", due_date: "2026-12-04", created_by: "demo-teacher" },
      { id: "asg-5", class_id: "cls-3", title: "Linear Equations Practice Set", due_date: "2026-12-05", created_by: "demo-teacher" },
      { id: "asg-6", class_id: "cls-4", title: "Essay: Renewable Energy", due_date: "2026-12-08", created_by: "demo-teacher" },
      { id: "asg-7", class_id: "cls-4", title: "Python Loops Mini-Project", due_date: "2026-12-11", created_by: "demo-teacher" },
      { id: "asg-8", class_id: "cls-5", title: "Cell Structure Lab Diagram", due_date: "2026-12-07", created_by: "demo-teacher" },
      { id: "asg-9", class_id: "cls-6", title: "Kinematics Lab Report", due_date: "2026-12-10", created_by: "demo-teacher" },
      { id: "asg-10", class_id: "cls-6", title: "Organic Chemistry Balancing Sheet", due_date: "2026-12-12", created_by: "demo-teacher" },
    ],
    results: [
      { id: "res-1", student_id: "stu-1", subject: "Mathematics", marks: 94, total: 100 },
      { id: "res-2", student_id: "stu-1", subject: "Science", marks: 89, total: 100 },
      { id: "res-3", student_id: "stu-1", subject: "English", marks: 91, total: 100 },
      { id: "res-4", student_id: "stu-1", subject: "Computer Basics", marks: 96, total: 100 },
      { id: "res-5", student_id: "stu-1", subject: "Urdu", marks: 88, total: 100 },
      { id: "res-6", student_id: "stu-2", subject: "Mathematics", marks: 87, total: 100 },
      { id: "res-7", student_id: "stu-2", subject: "Science", marks: 92, total: 100 },
      { id: "res-8", student_id: "stu-2", subject: "English", marks: 85, total: 100 },
      { id: "res-9", student_id: "stu-2", subject: "Urdu", marks: 90, total: 100 },
      { id: "res-10", student_id: "stu-3", subject: "General Science", marks: 91, total: 100 },
      { id: "res-11", student_id: "stu-5", subject: "Algebra", marks: 93, total: 100 },
      { id: "res-12", student_id: "stu-8", subject: "Computer Science", marks: 95, total: 100 },
      { id: "res-13", student_id: "stu-11", subject: "Physics", marks: 90, total: 100 },
    ],
  };
}

function getStore(): MockStore {
  const g = globalThis as typeof globalThis & { __eduvistaMockStoreV3?: MockStore };
  if (!g.__eduvistaMockStoreV3) {
    g.__eduvistaMockStoreV3 = createSeedStore();
  }
  return g.__eduvistaMockStoreV3;
}

function withRelations(table: keyof MockStore, row: Row, selectClause: string, store: MockStore): Row {
  const copy = { ...row };
  if (table === "classes" && selectClause.includes("subjects(")) {
    copy.subjects = store.subjects
      .filter((sub) => sub.class_id === row.id)
      .map((sub) => ({ name: sub.name }));
  }
  if ((table === "students" || table === "assignments" || table === "timetable") && selectClause.includes("classes(")) {
    const cls = store.classes.find((c) => c.id === row.class_id);
    copy.classes = cls ? { name: cls.name, zoom_link: cls.zoom_link } : null;
  }
  if (table === "timetable" && selectClause.includes("teachers(")) {
    const tch = store.teachers.find((t) => t.id === row.teacher_id);
    copy.teachers = tch ? { full_name: tch.full_name } : null;
  }
  return copy;
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""));
}

class MockQueryBuilder implements PromiseLike<{ data: any; error: null }> {
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectClause = "*";
  private payload: any = null;
  private onConflict?: string;
  private filters: Array<[string, any]> = [];
  private orGroups: Array<Array<[string, string]>> = [];
  private orderBy?: { col: string; ascending: boolean };
  private rowLimit?: number;
  private mode: "many" | "single" | "maybeSingle" = "many";

  constructor(
    private readonly table: string,
    private readonly activeProfile: Row,
    private readonly store: MockStore
  ) {}

  select(columns = "*") {
    this.selectClause = columns;
    return this;
  }

  insert(values: Row | Row[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Row) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  upsert(values: Row | Row[], options?: { onConflict?: string }) {
    this.op = "upsert";
    this.payload = values;
    this.onConflict = options?.onConflict;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push([column, value]);
    return this;
  }

  or(expression: string) {
    const clauses = expression
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part): [string, string] | null => {
        const match = part.match(/^([^.]+)\.eq\.(.+)$/);
        return match ? [match[1], match[2]] : null;
      })
      .filter((item): item is [string, string] => Boolean(item));
    if (clauses.length) this.orGroups.push(clauses);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderBy = { col: column, ascending: options?.ascending ?? true };
    return this;
  }

  limit(count: number) {
    this.rowLimit = count;
    return this;
  }

  single() {
    this.mode = "single";
    return this;
  }

  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private matchesFilters(row: Row): boolean {
    const eqOk = this.filters.every(([col, val]) => row[col] === val);
    const orOk = this.orGroups.every((group) => group.some(([col, val]) => row[col] === val));
    return eqOk && orOk;
  }

  private execute(): { data: any; error: null } {
    if (this.table === "profiles") {
      const rows = this.matchesFilters(this.activeProfile) ? [{ ...this.activeProfile }] : [];
      return {
        data: this.mode === "many" ? rows : rows[0] ?? null,
        error: null,
      };
    }

    const key = this.table as keyof MockStore;
    const rows = this.store[key];
    if (!rows) {
      return { data: this.mode === "many" ? [] : null, error: null };
    }

    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const inserted = items.map((item) => {
        const record: Row = { id: crypto.randomUUID(), ...item };
        if (key === "students") {
          record.fee_total = Number(record.fee_total ?? 0);
          record.fee_paid = Number(record.fee_paid ?? 0);
        }
        rows.push(record);
        return record;
      });
      return { data: this.mode === "many" ? inserted : inserted[0] ?? null, error: null };
    }

    if (this.op === "update") {
      const updated = rows.filter((row) => this.matchesFilters(row));
      for (const row of updated) {
        Object.assign(row, this.payload);
      }
      return { data: this.mode === "many" ? updated : updated[0] ?? null, error: null };
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const conflictCols = this.onConflict?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
      const upserted: Row[] = [];
      for (const item of items) {
        const existing = conflictCols.length
          ? rows.find((row) => conflictCols.every((col) => row[col] === item[col]))
          : undefined;
        if (existing) {
          Object.assign(existing, item);
          upserted.push(existing);
        } else {
          const record: Row = { id: crypto.randomUUID(), ...item };
          rows.push(record);
          upserted.push(record);
        }
      }
      return { data: this.mode === "many" ? upserted : upserted[0] ?? null, error: null };
    }

    if (this.op === "delete") {
      const remaining = rows.filter((row) => !this.matchesFilters(row));
      this.store[key] = remaining;
      return { data: null, error: null };
    }

    let selected = rows
      .filter((row) => this.matchesFilters(row))
      .map((row) => withRelations(key, row, this.selectClause, this.store));

    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      selected = selected.sort((a, b) => {
        const cmp = compareValues(a[col], b[col]);
        return ascending ? cmp : -cmp;
      });
    }

    if (this.rowLimit !== undefined) {
      selected = selected.slice(0, this.rowLimit);
    }

    if (this.mode === "single" || this.mode === "maybeSingle") {
      return { data: selected[0] ?? null, error: null };
    }
    return { data: selected, error: null };
  }

  then<TResult1 = { data: any; error: null }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

/** Lightweight server-side Supabase mock backed by session cookies and global in-memory seed data. */
export async function createMockServerClient() {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get(DEMO_ROLE_COOKIE)?.value;
  const nameCookie = cookieStore.get(DEMO_NAME_COOKIE)?.value;
  const role = normalizeDemoRole(roleCookie);
  const fullName = nameCookie ? decodeURIComponent(nameCookie) : DEMO_DEFAULT_NAMES[role];
  const userId = `demo-${role}`;
  const activeProfile = { id: userId, full_name: fullName, role };
  const store = getStore();

  return {
    auth: {
      async getUser() {
        if (!roleCookie) {
          return { data: { user: null }, error: null };
        }
        return {
          data: {
            user: {
              id: userId,
              email: `${role}@eduvista.local`,
              user_metadata: { full_name: fullName },
            },
          },
          error: null,
        };
      },
      async signOut() {
        cookieStore.set(DEMO_ROLE_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
        cookieStore.set(DEMO_NAME_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
        return { error: null };
      },
    },
    from(table: string) {
      return new MockQueryBuilder(table, activeProfile, store);
    },
  };
}
