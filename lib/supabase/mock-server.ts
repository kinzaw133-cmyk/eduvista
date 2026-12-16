import { cookies } from "next/headers";
import {
  DEMO_DEFAULT_NAMES,
  DEMO_NAME_COOKIE,
  DEMO_ROLE_COOKIE,
  normalizeDemoRole,
} from "./config";
import {
  DEFAULT_ROLE_GRANTS,
  SAMPLE_ALERT_LOGS,
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_ASSIGNMENTS,
  SAMPLE_ATTENDANCE,
  SAMPLE_AUDIT_LOGS,
  SAMPLE_CLASSES,
  SAMPLE_EXAM_SCHEDULE,
  SAMPLE_FEE_PAYMENTS,
  SAMPLE_PAYMENT_VERIFICATIONS,
  SAMPLE_PROFILES,
  SAMPLE_RESULTS,
  SAMPLE_STAFF_ATTENDANCE,
  SAMPLE_STAFF_PAYROLL,
  SAMPLE_STUDENTS,
  SAMPLE_SUBJECTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_TEACHERS,
  SAMPLE_TIMETABLE,
} from "../sample-data";

type Row = Record<string, any>;

interface MockStore {
  profiles: Row[];
  classes: Row[];
  subjects: Row[];
  teachers: Row[];
  students: Row[];
  timetable: Row[];
  attendance: Row[];
  assignments: Row[];
  results: Row[];
  announcements: Row[];
  fee_payments: Row[];
  payment_verifications: Row[];
  alert_logs: Row[];
  staff_attendance: Row[];
  staff_payroll: Row[];
  exam_schedule: Row[];
  assignment_submissions: Row[];
  role_permissions: Row[];
  permission_audit_logs: Row[];
}

function createSeedStore(): MockStore {
  return {
    profiles: SAMPLE_PROFILES.map((r) => ({ ...r })),
    classes: SAMPLE_CLASSES.map((r) => ({ ...r })),
    subjects: SAMPLE_SUBJECTS.map((r) => ({ ...r })),
    teachers: SAMPLE_TEACHERS.map((r) => ({ ...r })),
    students: SAMPLE_STUDENTS.map((r) => ({ ...r })),
    timetable: SAMPLE_TIMETABLE.map((r) => ({ ...r })),
    attendance: SAMPLE_ATTENDANCE.map((r) => ({ ...r })),
    assignments: SAMPLE_ASSIGNMENTS.map((r) => ({ ...r })),
    results: SAMPLE_RESULTS.map((r) => ({ ...r })),
    announcements: SAMPLE_ANNOUNCEMENTS.map((r) => ({ ...r })),
    fee_payments: SAMPLE_FEE_PAYMENTS.map((r) => ({ ...r })),
    payment_verifications: SAMPLE_PAYMENT_VERIFICATIONS.map((r) => ({ ...r })),
    alert_logs: SAMPLE_ALERT_LOGS.map((r) => ({ ...r })),
    staff_attendance: SAMPLE_STAFF_ATTENDANCE.map((r) => ({ ...r })),
    staff_payroll: SAMPLE_STAFF_PAYROLL.map((r) => ({ ...r })),
    exam_schedule: SAMPLE_EXAM_SCHEDULE.map((r) => ({ ...r })),
    assignment_submissions: SAMPLE_SUBMISSIONS.map((r) => ({ ...r })),
    role_permissions: Object.entries(DEFAULT_ROLE_GRANTS).map(([role, grants]) => ({
      role,
      grants: { ...grants },
      updated_at: new Date().toISOString(),
    })),
    permission_audit_logs: SAMPLE_AUDIT_LOGS.map((r) => ({ ...r })),
  };
}

function getStore(): MockStore {
  const g = globalThis as typeof globalThis & { __eduvistaMockStoreV6?: MockStore };
  if (!g.__eduvistaMockStoreV6) {
    g.__eduvistaMockStoreV6 = createSeedStore();
  }
  return g.__eduvistaMockStoreV6;
}

function withRelations(table: keyof MockStore, row: Row, selectClause: string, store: MockStore): Row {
  const copy = { ...row };
  if (table === "classes" && selectClause.includes("subjects(")) {
    copy.subjects = store.subjects
      .filter((sub) => sub.class_id === row.id)
      .map((sub) => ({ name: sub.name }));
  }
  if (
    (table === "students" || table === "assignments" || table === "timetable" || table === "announcements" || table === "exam_schedule") &&
    selectClause.includes("classes(")
  ) {
    const cls = store.classes.find((c) => c.id === row.class_id);
    copy.classes = cls
      ? { name: cls.name, bise_board: cls.bise_board, bise_group: cls.bise_group }
      : null;
  }
  if ((table === "timetable" || table === "staff_attendance" || table === "staff_payroll") && selectClause.includes("teachers(")) {
    const tch = store.teachers.find((t) => t.id === row.teacher_id);
    copy.teachers = tch
      ? {
          full_name: tch.full_name,
          department: tch.department,
          designation: tch.designation,
          teacher_type: tch.teacher_type ?? "overall",
          specialization: tch.specialization ?? null,
        }
      : null;
  }
  if (
    (table === "assignment_submissions" || table === "results" || table === "fee_payments" || table === "payment_verifications") &&
    selectClause.includes("students(")
  ) {
    const stu = store.students.find((s) => s.id === row.student_id);
    copy.students = stu
      ? { full_name: stu.full_name, gr_number: stu.gr_number, class_id: stu.class_id }
      : null;
  }
  if (table === "assignment_submissions" && selectClause.includes("assignments(")) {
    const asg = store.assignments.find((a) => a.id === row.assignment_id);
    copy.assignments = asg ? { title: asg.title, class_id: asg.class_id } : null;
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
  private inFilters: Array<[string, any[]]> = [];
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

  in(column: string, values: any[]) {
    this.inFilters.push([column, values]);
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
    const inOk = this.inFilters.every(([col, vals]) => vals.includes(row[col]));
    const orOk = this.orGroups.every((group) => group.some(([col, val]) => row[col] === val));
    return eqOk && inOk && orOk;
  }

  private execute(): { data: any; error: null } {
    if (this.table === "profiles" && this.op === "select" && this.filters.some(([c, v]) => c === "id" && v === this.activeProfile.id)) {
      return {
        data: this.mode === "many" ? [{ ...this.activeProfile }] : { ...this.activeProfile },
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
          if (!record.gr_number) {
            record.gr_number = `GR-${1001 + rows.length}`;
          }
          if (!record.portal_pin) {
            record.portal_pin = "1234";
          }
          if (!record.status) {
            record.status = "active";
          }
        }
        if ((key === "announcements" || key === "alert_logs" || key === "permission_audit_logs") && !record.created_at) {
          record.created_at = new Date().toISOString();
        }
        if (key === "fee_payments" && !record.paid_at) {
          record.paid_at = new Date().toISOString();
        }
        if (key === "payment_verifications" && !record.submitted_at) {
          record.submitted_at = new Date().toISOString();
          record.status = record.status || "pending";
        }
        if (key === "assignment_submissions" && !record.submitted_at) {
          record.submitted_at = new Date().toISOString();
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
          if (key === "assignment_submissions" && !record.submitted_at) {
            record.submitted_at = new Date().toISOString();
          }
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

/** Server-side portal store backed by cookies and in-memory seed data when Supabase is absent/offline. */
export async function createMockServerClient() {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get(DEMO_ROLE_COOKIE)?.value;
  const nameCookie = cookieStore.get(DEMO_NAME_COOKIE)?.value;
  const role = normalizeDemoRole(roleCookie);
  let fullName = DEMO_DEFAULT_NAMES[role];
  if (nameCookie) {
    try {
      fullName = decodeURIComponent(nameCookie);
    } catch {
      fullName = nameCookie;
    }
  }
  const userId = `demo-${role}`;
  const activeProfile = { id: userId, full_name: fullName, role };
  const store = getStore();

  return {
    auth: {
      async getUser() {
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
