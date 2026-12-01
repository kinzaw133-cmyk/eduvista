"use client";

import { useState } from "react";
import { sbBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured, type DemoRole } from "@/lib/supabase/config";
import {
  MIN_PASSWORD_LENGTH,
  setDemoSessionCookies,
  validateDemoPassword,
} from "@/lib/supabase/mock-browser";
import { alertError, alertInfo, confirmPopup } from "@/lib/swal";
import { BookOpenIcon, GraduationCapIcon, ShieldCheckIcon, UsersIcon } from "@/components/icons";
import { EduVistaLogo } from "@/components/eduvista-logo";

interface RoleGuideItem {
  role: DemoRole;
  label: string;
  access: string;
  description: string;
}

const ROLE_GUIDE: RoleGuideItem[] = [
  {
    role: "admin",
    label: "Principal (Admin)",
    access: "Sign up or Sign in",
    description: "Manage teachers, students, fees, classes, Zoom links, permissions & queries.",
  },
  {
    role: "teacher",
    label: "Teacher",
    access: "Sign up or Sign in",
    description: "Mark daily attendance, publish assignments, view analytics & respond to queries.",
  },
  {
    role: "student",
    label: "Student",
    access: "Sign up or Sign in",
    description: "View attendance graphs, fees, exam results, timetable & Zoom links.",
  },
  {
    role: "parent",
    label: "Parent",
    access: "Sign up or Sign in",
    description: "Monitor child attendance, fee balance, results, graphs & support queries.",
  },
];

const PREVIEW_REGISTRY_KEY = "eduvista_preview_users";

function readPreviewRegistry(): Record<string, DemoRole> {
  try {
    const raw = localStorage.getItem(PREVIEW_REGISTRY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DemoRole>) : {};
  } catch {
    return {};
  }
}

function savePreviewEmail(email: string, role: DemoRole) {
  try {
    const reg = readPreviewRegistry();
    reg[email.toLowerCase()] = role;
    localStorage.setItem(PREVIEW_REGISTRY_KEY, JSON.stringify(reg));
  } catch {}
}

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
  const [msgType, setMsgType] = useState<"error" | "info">("error");
  const [selectedRole, setSelectedRole] = useState<DemoRole>("student");
  const demoMode = !isSupabaseConfigured();

  const activeGuide = ROLE_GUIDE.find((item) => item.role === selectedRole) ?? ROLE_GUIDE[2];

  async function promptAlreadyRegistered() {
    const text = "This email is already registered. Please sign in to continue.";
    setMsgType("info");
    setMsg(text);
    await alertInfo("Already registered", text);
    setMode("in");
  }

  async function promptMustRegister(detail?: string) {
    const text = detail || "This email is not registered yet. You have to register first.";
    setMsgType("error");
    setMsg(text);
    const goToRegister = await confirmPopup({
      title: "You have to register first",
      text,
      confirmText: "Register now",
    });
    if (goToRegister) {
      setMode("up");
      setMsg("");
    }
  }

  async function submit(f: FormData) {
    setMsg("");
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const fullName = mode === "up" ? String(f.get("name") ?? "").trim() : undefined;

    if (demoMode) {
      const passwordError = validateDemoPassword(password);
      if (passwordError) {
        setMsgType("error");
        setMsg(passwordError);
        await alertError("Invalid password", passwordError);
        return;
      }

      if (email) {
        const reg = readPreviewRegistry();
        const key = email.toLowerCase();
        if (mode === "up" && reg[key]) {
          await promptAlreadyRegistered();
          return;
        }
        if (mode === "in" && !reg[key]) {
          await promptMustRegister("No account found for this email. You have to register first.");
          return;
        }
        if (mode === "up") savePreviewEmail(email, selectedRole);
        setDemoSessionCookies(mode === "in" ? reg[key] ?? selectedRole : selectedRole, fullName);
      } else {
        setDemoSessionCookies(selectedRole, fullName);
      }

      location.href = "/dashboard";
      return;
    }

    const s = sbBrowser();

    if (mode === "up") {
      const r = await s.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, role: selectedRole } },
      });

      const alreadyExistsError =
        r.error &&
        /already|registered|exists/i.test(r.error.message);
      const duplicateObfuscatedUser =
        !r.error &&
        r.data.user &&
        Array.isArray(r.data.user.identities) &&
        r.data.user.identities.length === 0;

      if (alreadyExistsError || duplicateObfuscatedUser) {
        await promptAlreadyRegistered();
        return;
      }

      if (r.error) {
        const friendlyError = r.error.message.toLowerCase().includes("rate limit")
          ? "Supabase email limit reached (2/hr on default mailer). Turn OFF 'Confirm email' under Authentication → Providers → Email in Supabase Dashboard, or enable Custom SMTP."
          : r.error.message;
        setMsgType("error");
        setMsg(friendlyError);
        await alertError("Registration failed", friendlyError);
        return;
      }

      if (!r.data.session) {
        setMsgType("info");
        setMsg("Account created! Check your email to confirm, then sign in.");
        await alertInfo("Confirm your email", "Check your inbox to confirm your account before signing in.");
        setMode("in");
        return;
      }

      location.href = "/dashboard";
      return;
    }

    const r = await s.auth.signInWithPassword({ email, password });

    if (r.error) {
      const lower = r.error.message.toLowerCase();
      if (lower.includes("email not confirmed")) {
        const text = "Your email is registered but not confirmed yet. Check your inbox or turn OFF Confirm email in Supabase.";
        setMsgType("info");
        setMsg(text);
        await alertInfo("Confirm your email", text);
        return;
      }
      if (lower.includes("invalid login credentials")) {
        await promptMustRegister(
          "No active account matched this email and password. If you haven't registered yet, you have to register first."
        );
        return;
      }
      setMsgType("error");
      setMsg(r.error.message);
      await alertError("Sign in failed", r.error.message);
      return;
    }

    location.href = "/dashboard";
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#0B1F44] via-[#122D61] to-[#0B1F44] p-4">
      <form
        action={submit}
        autoComplete={demoMode ? "off" : "on"}
        className="card w-full max-w-md space-y-4"
      >
        <EduVistaLogo variant="light" showTagline />

        <div className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-700 ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-navy">Select Portal Role</p>
            {demoMode && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                Preview
              </span>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {ROLE_GUIDE.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => {
                  setSelectedRole(item.role);
                  setMsg("");
                }}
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

          <div className="mt-2.5 rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-navy">{activeGuide.label}</span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-brand">
                {activeGuide.access}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{activeGuide.description}</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {mode === "up" && <input name="name" required placeholder="Full name" className="inp" />}
          <input
            name="email"
            type="email"
            required={!demoMode}
            autoComplete={demoMode ? "off" : "email"}
            placeholder={demoMode ? "Email (optional in preview)" : "Email"}
            className="inp"
          />
          <input
            name="password"
            type="password"
            minLength={MIN_PASSWORD_LENGTH}
            required
            autoComplete={demoMode || mode === "up" ? "new-password" : "current-password"}
            placeholder={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}
            className="inp"
          />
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

        <button className="btn w-full">
          {mode === "in" ? "Sign in" : `Register as ${activeGuide.label}`}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setMsg("");
          }}
          className="w-full text-xs font-medium text-brand hover:underline"
        >
          {mode === "in" ? "New here? Register an account" : "Already registered? Sign in"}
        </button>

        <p className="pt-1 text-center text-[11px] italic text-slate-400">Empowering Education Together</p>
      </form>
    </main>
  );
}
