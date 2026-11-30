"use client";
import { useState } from "react";
import { sbBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured, type DemoRole } from "@/lib/supabase/config";
import {
  MIN_PASSWORD_LENGTH,
  setDemoSessionCookies,
  validateDemoPassword,
} from "@/lib/supabase/mock-browser";
import { alertError, alertInfo } from "@/lib/swal";
import { BookOpenIcon, GraduationCapIcon, ShieldCheckIcon, UsersIcon } from "@/components/icons";
import { EduVistaLogo } from "@/components/eduvista-logo";

const DEMO_OPTIONS: Array<[DemoRole, string]> = [
  ["admin", "Principal (Admin)"],
  ["teacher", "Teacher"],
  ["student", "Student"],
  ["parent", "Parent"],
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

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState("");
  const [selectedRole, setSelectedRole] = useState<DemoRole>("admin");
  const demoMode = !isSupabaseConfigured();

  async function submit(f: FormData) {
    setMsg("");
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");

    if (demoMode) {
      const passwordError = validateDemoPassword(password);
      if (passwordError) {
        setMsg(passwordError);
        await alertError("Invalid password", passwordError);
        return;
      }
      const fullName = mode === "up" ? String(f.get("name") ?? "").trim() : undefined;
      setDemoSessionCookies(selectedRole, fullName);
      location.href = "/dashboard";
      return;
    }

    const s = sbBrowser();
    const r = mode === "in" ? await s.auth.signInWithPassword({ email, password })
      : await s.auth.signUp({ email, password, options: { data: { full_name: String(f.get("name")) } } });
    if (r.error) {
      setMsg(r.error.message);
      await alertError("Authentication error", r.error.message);
      return;
    }
    if (mode === "up" && !r.data.session) {
      setMsg("Check your email to confirm.");
      await alertInfo("Confirm your email", "Check your inbox to confirm your account before signing in.");
      return;
    }
    location.href = "/dashboard";
  }

  return (<main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#0B1F44] via-[#122D61] to-[#0B1F44] p-4"><form action={submit} autoComplete={demoMode ? "off" : "on"} className="card w-full max-w-sm space-y-3.5">
    <EduVistaLogo variant="light" showTagline />
    {demoMode && <div className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
      <p className="font-semibold">Local preview mode (Supabase not configured yet)</p>
      <p className="mt-1 text-[11px] text-amber-800">Select a role and enter a {MIN_PASSWORD_LENGTH}+ character password (not saved in credentials):</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {DEMO_OPTIONS.map(([role, label]) => (
          <button
            key={role}
            type="button"
            onClick={() => { setSelectedRole(role); setMsg(""); }}
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium ring-1 transition ${
              selectedRole === role
                ? "bg-navy text-white ring-navy"
                : "bg-white text-navy ring-amber-300 hover:bg-amber-100"
            }`}
          >
            {roleIcon(role)}
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
    </div>}
    {mode === "up" && <input name="name" required placeholder="Full name" className="inp" />}
    <input name="email" type="email" required={!demoMode} autoComplete={demoMode ? "off" : "email"} placeholder={demoMode ? "Email (optional in preview)" : "Email"} className="inp" />
    <input name="password" type="password" minLength={MIN_PASSWORD_LENGTH} required autoComplete={demoMode || mode === "up" ? "new-password" : "current-password"} placeholder={`Password (min ${MIN_PASSWORD_LENGTH} characters)`} className="inp" />
    {msg && <p className="text-sm text-red-600">{msg}</p>}
    <button className="btn w-full">{demoMode ? `${mode === "in" ? "Sign in" : "Create account"} as ${DEMO_OPTIONS.find(([r]) => r === selectedRole)?.[1]}` : mode === "in" ? "Sign in" : "Create account"}</button>
    <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-xs text-brand">{mode === "in" ? "New here? Sign up" : "Have an account? Sign in"}</button>
    <p className="pt-1 text-center text-[11px] italic text-slate-400">Empowering Education Together</p>
  </form></main>);
}
