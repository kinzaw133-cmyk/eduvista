"use client";

import { DownloadIcon } from "@/components/icons";
import { toastSuccess } from "@/lib/swal";

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ExportCsvButton({
  filename,
  headers,
  rows,
  label = "Export CSV",
  className = "btn-secondary text-xs px-3 py-1.5 print:hidden",
}: {
  filename: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
  label?: string;
  className?: string;
}) {
  function handleExport() {
    const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
    const csv = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    void toastSuccess("CSV downloaded", link.download);
  }

  return (
    <button type="button" onClick={handleExport} className={className}>
      <DownloadIcon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
