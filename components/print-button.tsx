"use client";

import { PrinterIcon } from "@/components/icons";

export function PrintButton({
  label = "Print",
  className = "btn-secondary text-xs px-3 py-1.5 print:hidden",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <PrinterIcon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
