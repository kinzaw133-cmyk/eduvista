import { cookies } from "next/headers";
import { LanguageProvider } from "@/components/language-provider";
import { LANG_COOKIE, LANGUAGE_META, normalizeLanguage } from "@/lib/i18n";
import "./globals.css";

export const metadata = {
  title: "EduVista – Sindh School Management System",
  description: "Learn • Manage • Grow — GR Register, Sindh BISE, 3-Copy Challan, WhatsApp Alerts & Offline Attendance",
  manifest: "/manifest.json",
};

export default async function Root({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const initialLang = normalizeLanguage(cookieStore.get(LANG_COOKIE)?.value);
  const dir = LANGUAGE_META[initialLang].dir;

  return (
    <html lang={initialLang} dir={dir}>
      <head>
        <meta name="theme-color" content="#0B1F44" />
      </head>
      <body>
        <LanguageProvider initialLang={initialLang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
