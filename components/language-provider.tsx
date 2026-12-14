"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  LANG_COOKIE,
  LANGUAGE_META,
  normalizeLanguage,
  TRANSLATIONS,
  type AppLanguage,
} from "@/lib/i18n";
import { GlobeIcon } from "@/components/icons";

interface LanguageContextValue {
  lang: AppLanguage;
  dir: "ltr" | "rtl";
  setLanguage: (lang: AppLanguage) => void;
  t: (typeof TRANSLATIONS)["en"];
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  dir: "ltr",
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

export function LanguageProvider({
  initialLang = "en",
  children,
}: {
  initialLang?: AppLanguage;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState<AppLanguage>(initialLang);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_COOKIE);
      if (saved === "en" || saved === "ur" || saved === "sd") {
        setLang(saved);
      }
    } catch {}

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    const meta = LANGUAGE_META[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
  }, [lang]);

  function setLanguage(next: AppLanguage) {
    const clean = normalizeLanguage(next);
    setLang(clean);
    document.cookie = `${LANG_COOKIE}=${clean}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    try {
      localStorage.setItem(LANG_COOKIE, clean);
    } catch {}
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir: LANGUAGE_META[lang].dir,
        setLanguage,
        t: TRANSLATIONS[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSwitcher({ variant = "light" }: { variant?: "light" | "dark" }) {
  const { lang, setLanguage } = useLanguage();
  const isDark = variant === "dark";

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full p-1 text-[11px] font-bold ${
        isDark ? "bg-white/10 ring-1 ring-white/15" : "bg-slate-100 ring-1 ring-slate-200/80"
      }`}
      role="group"
      aria-label="Language switcher"
    >
      <GlobeIcon className={`ml-1.5 h-3.5 w-3.5 ${isDark ? "text-gold" : "text-brand"}`} />
      {(["en", "ur", "sd"] as AppLanguage[]).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            className={`rounded-full px-2 py-0.5 transition ${
              active
                ? isDark
                  ? "bg-gold text-navy shadow-sm"
                  : "bg-navy text-white shadow-sm"
                : isDark
                  ? "text-blue-100/80 hover:text-white"
                  : "text-slate-600 hover:text-ink"
            }`}
          >
            {LANGUAGE_META[code].nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
