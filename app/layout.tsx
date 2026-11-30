import "./globals.css";

export const metadata = {
  title: "EduVista – School Management System",
  description: "Learn • Manage • Grow — Empowering Education Together",
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
