"use client";

import Link from "next/link";
import { useState } from "react";
import { sbBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured, type DemoRole } from "@/lib/supabase/config";
import {
  clearDemoSessionCookies,
  MIN_PASSWORD_LENGTH,
  setDemoSessionCookies,
  validateDemoPassword,
} from "@/lib/supabase/mock-browser";
import { alertError, alertInfo, toastSuccess } from "@/lib/swal";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  GraduationCapIcon,
  KeyIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";
import { EduVistaLogo } from "@/components/eduvista-logo";

const ROLE_OPTIONS: Array<{ role: DemoRole; label: string; desc: string }> = [
  { role: "admin", label: "Principal (Admin)", desc: "GR Register, Fees, Staff Payroll & SEMIS" },
  { role: "teacher", label: "Teacher", desc: "Offline PWA Attendance, Marks & BISE" },
  { role: "student", label: "Student", desc: "Attendance, Challan, BISE & Report Card" },
  { role: "parent", label: "Parent", desc: "Child Fees, WhatsApp Alerts & Progress" },
];

function roleIcon(role: DemoRole) {
  switch (role) {
    case "admin":
      return <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />;
    case "teacher":
      return <UsersIcon className="h-3.5 w-3.5 shrink-0" />;
    case "student":
      return <GraduationCapIcon className="h-3.5 w-3.5 shrink-0" />;
    case "parent":
      return <BookOpenIcon className="h-3.5 w-3.5 shrink-0" />;
  }
}

export default function HybridLoginPage() {
  const [authTab, setAuthTab] = useState<"pin" | "email">("pin");
  const [portalRole, setPortalRole] = useState<"student" | "parent">("parent");
  const [identifier, setIdentifier] = useState("GR-1001");
  const [secret, setSecret] = useState("1234");

  const [emailMode, setEmailMode] = useState<"in" | "up">("in");
  const [selectedRole, setSelectedRole] = useState<DemoRole>("admin");
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"error" | "info">("info");
  const [busy, setBusy] = useState(false);

  const supabaseEnabled = isSupabaseConfigured();

  async function handlePinLogin(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, secret, portalRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsgType("error");
        setMsg(data?.error || "Invalid GR/Roll number or Phone/PIN.");
        await alertError("Access denied", data?.error || "Check GR Number & Phone/PIN.");
        return;
      }
      await toastSuccess("Portal unlocked", `Welcome ${data.student?.full_name ?? ""}`);
      window.location.assign("/student");
    } catch {
      setMsgType("error");
      setMsg("Could not verify GR/PIN right now.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailAuth(formData: FormData) {
    setMsg("");
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = emailMode === "up" ? String(formData.get("name") ?? "").trim() : undefined;

    if (!supabaseEnabled) {
      const err = validateDemoPassword(password);
      if (err) {
        setMsgType("error");
        setMsg(err);
        await alertError("Invalid password", err);
        return;
      }
      setDemoSessionCookies(selectedRole, fullName);
      window.location.assign(selectedRole === "admin" ? "/admin" : selectedRole === "teacher" ? "/teacher" : "/student");
      return;
    }

    setBusy(true);
    try {
      clearDemoSessionCookies();
      const s = sbBrowser();
      if (emailMode === "up") {
        const r = await s.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, role: selectedRole } },
        });
        if (r.error) throw new Error(r.error.message);
        if (!r.data.session) {
          setMsgType("info");
          setMsg("Account created! Check your email to confirm, then sign in.");
          await alertInfo("Confirm your email", "Check your inbox to confirm before signing in.");
          setEmailMode("in");
          return;
        }
      } else {
        const r = await s.auth.signInWithPassword({ email, password });
        if (r.error) throw new Error(r.error.message);
      }
      window.location.assign("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      const isFetchFail = /failed to fetch|network/i.test(message);
      const friendly = isFetchFail
        ? "Supabase project is currently unreachable (Failed to fetch). Use GR/PIN access above or open the dashboard directly below."
        : message;
      setMsgType("error");
      setMsg(friendly);
      await alertError("Sign in note", friendly);
    } finally {
      setBusy(false);
    }
  }

  function openDirectly(role: DemoRole) {
    setDemoSessionCookies(role);
    window.location.assign(role === "admin" ? "/admin" : role === "teacher" ? "/teacher" : "/student");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#0B1F44] via-[#122D61] to-[#0B1F44] p-4">
      <div className="card w-full max-w-md space-y-4">
        <EduVistaLogo variant="light" showTagline />

        {/* Auth Method Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setAuthTab("pin");
              setMsg("");
            }}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl py-2.5 transition ${
              authTab === "pin" ? "bg-navy text-white shadow-sm" : "text-slate-600 hover:text-ink"
            }`}
          >
            <KeyIcon className="h-4 w-4" /> GR No + Phone / PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("email");
              setMsg("");
            }}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl py-2.5 transition ${
              authTab === "email" ? "bg-navy text-white shadow-sm" : "text-slate-600 hover:text-ink"
            }`}
          >
            <ShieldCheckIcon className="h-4 w-4" /> Staff / Supabase
          </button>
        </div>

        {authTab === "pin" ? (
          <form onSubmit={handlePinLogin} className="space-y-3">
            <div className="rounded-2xl bg-blue-50/70 p-3 text-xs text-navy ring-1 ring-blue-200/70">
              <p className="font-bold">Easy Parent & Student Access</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Enter student <strong>GR Number</strong> (e.g. <code>GR-1001</code>, <code>GR-1009</code>) or{" "}
                <strong>Roll No</strong> + parent WhatsApp number or 4-digit PIN (<code>1234</code>).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(["parent", "student"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPortalRole(r)}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold capitalize ring-1 transition ${
                    portalRole === r
                      ? "bg-brand text-white ring-brand"
                      : "bg-white text-navy ring-slate-200 hover:bg-blue-50"
                  }`}
                >
                  {roleIcon(r)} {r} Portal
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                placeholder="GR Number (e.g. GR-1001) or Roll No"
                className="inp"
              />
              <div className="relative">
                <input
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  required
                  placeholder="Parent Phone (0300...) or 4-digit PIN"
                  className="inp !pl-10"
                />
                <PhoneIcon className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {msg && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  msgType === "info"
                    ? "bg-blue-50 text-brand ring-1 ring-blue-200"
                    : "bg-rose-50 text-rose-600 ring-1 ring-rose-200"
                }`}
              >
                {msg}
              </p>
            )}

            <button disabled={busy} className="btn w-full">
              {busy ? "Verifying..." : `Open ${portalRole === "parent" ? "Parent" : "Student"} Portal`}
            </button>
          </form>
        ) : (
          <form action={handleEmailAuth} className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {ROLE_OPTIONS.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => setSelectedRole(item.role)}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold ring-1 transition ${
                    selectedRole === item.role
                      ? "bg-navy text-white ring-navy"
                      : "bg-white text-navy ring-slate-200 hover:bg-blue-50"
                  }`}
                >
                  {roleIcon(item.role)}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>

            {emailMode === "up" && <input name="name" required placeholder="Full name" className="inp" />}
            <input name="email" type="email" required placeholder="Email address" className="inp" />
            <input
              name="password"
              type="password"
              minLength={MIN_PASSWORD_LENGTH}
              required
              placeholder={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}
              className="inp"
            />

            {msg && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  msgType === "info"
                    ? "bg-blue-50 text-brand ring-1 ring-blue-200"
                    : "bg-rose-50 text-rose-600 ring-1 ring-rose-200"
                }`}
              >
                {msg}
              </p>
            )}

            <button disabled={busy} className="btn w-full">
              {emailMode === "in" ? "Sign in" : "Register account"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEmailMode(emailMode === "in" ? "up" : "in");
                setMsg("");
              }}
              className="w-full text-xs font-medium text-brand hover:underline"
            >
              {emailMode === "in" ? "New staff/user? Register an account" : "Already registered? Sign in"}
            </button>
          </form>
        )}

        <div className="border-t border-slate-100 pt-3 text-center space-y-2">
          <button
            type="button"
            onClick={() => openDirectly("admin")}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-blue-50 hover:text-brand"
          >
            <span>Continue directly to Open Admin Dashboard</span>
            <ArrowUpRightIcon className="h-4 w-4" />
          </button>
          <p className="text-[11px] italic text-slate-400">
            <Link href="/admin" className="hover:underline">
              Empowering Education Together · Sindh School Edition
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
