interface EduVistaLogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
  showTagline?: boolean;
}

export function EduVistaMark({
  variant = "light",
  className = "h-11 w-11",
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const capColor = variant === "dark" ? "#FFFFFF" : "#0B1F44";
  const baseWingColor = variant === "dark" ? "#2563EB" : "#0B1F44";

  return (
    <svg viewBox="0 0 120 112" fill="none" className={className} aria-hidden="true">
      {/* 4-point star */}
      <path d="M60 4L63.4 12.2L71.6 15.6L63.4 19L60 27.2L56.6 19L48.4 15.6L56.6 12.2L60 4Z" fill="#F59E0B" />
      {/* Graduation cap */}
      <path d="M26 35L60 23L94 35L60 47L26 35Z" fill={capColor} />
      <path d="M39 40V50.5C39 55.2 48.4 59 60 59C71.6 59 81 55.2 81 50.5V40L60 47.6L39 40Z" fill={capColor} />
      {/* Tassel */}
      <path d="M86 37.5V54" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="86" cy="56.5" r="3" fill="#F59E0B" />
      {/* Student figure */}
      <circle cx="60" cy="52" r="5.6" fill={capColor} />
      <path d="M42 54C49 60.5 55.5 68 60 77.5C64.5 68 71 60.5 78 54C72.5 65 66 74.5 60 88C54 74.5 47.5 65 42 54Z" fill={capColor} />
      {/* Gold upper open-book swooshes */}
      <path d="M16 61C32 57.5 47 66 57 83.5C43 71 29.5 68 16 70.5V61Z" fill="#F59E0B" />
      <path d="M104 61C88 57.5 73 66 63 83.5C77 71 90.5 68 104 70.5V61Z" fill="#F59E0B" />
      {/* Blue & Navy lower open-book swooshes */}
      <path d="M11 76C29 71.5 46 80 59 100C43 87 27.5 83.5 12 86L11 76Z" fill="#2563EB" />
      <path d="M109 76C91 71.5 74 80 61 100C77 87 92.5 83.5 108 86L109 76Z" fill="#2563EB" />
      <path d="M20 90C35 88 47.5 94 60 107C72.5 94 85 88 100 90C85 95 72 100.5 60 109C48 100.5 35 95 20 90Z" fill={baseWingColor} />
    </svg>
  );
}

export function EduVistaLogo({
  variant = "light",
  compact = false,
  showTagline = false,
}: EduVistaLogoProps) {
  const isDark = variant === "dark";

  return (
    <div className={`flex items-center ${compact ? "gap-2.5" : "gap-3.5"}`}>
      <div
        className={`grid shrink-0 place-items-center rounded-2xl p-1.5 ${
          isDark
            ? "bg-white/10 ring-1 ring-white/15"
            : "bg-slate-50 ring-1 ring-slate-200/80"
        }`}
      >
        <EduVistaMark variant={variant} className={compact ? "h-9 w-9" : "h-12 w-12"} />
      </div>

      <div className="min-w-0">
        <div className={`flex items-baseline font-extrabold tracking-tight ${compact ? "text-lg" : "text-2xl"}`}>
          <span className={isDark ? "text-white" : "text-navy"}>Edu</span>
          <span className="text-brand">Vista</span>
          <sup className={`ml-0.5 text-[9px] font-bold ${isDark ? "text-white/60" : "text-slate-400"}`}>TM</sup>
        </div>
        <p className={`truncate font-medium ${compact ? "text-[10px]" : "text-[11px]"} ${isDark ? "text-blue-100/75" : "text-slate-600"}`}>
          School Management System
        </p>
        {showTagline && (
          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold italic text-slate-500">
            <span className="h-[1.5px] w-4 rounded-full bg-gold" />
            <span>Learn</span>
            <span className="text-gold">•</span>
            <span>Manage</span>
            <span className="text-gold">•</span>
            <span>Grow</span>
            <span className="h-[1.5px] w-4 rounded-full bg-gold" />
          </div>
        )}
      </div>
    </div>
  );
}
