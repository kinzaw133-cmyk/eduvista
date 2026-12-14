"use client";

import Link from "next/link";
import { useState } from "react";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { LanguageSwitcher, useLanguage } from "@/components/language-provider";
import { PrintButton } from "@/components/print-button";

interface ChallanStudent {
  id: string;
  gr_number: string;
  roll_number: string;
  full_name: string;
  father_name: string;
  class_name: string;
  fee_total: number;
  fee_paid: number;
}

export function ChallanClient({
  student,
  backHref,
}: {
  student: ChallanStudent;
  backHref: string;
}) {
  const { t } = useLanguage();
  const [month, setMonth] = useState("December 2026");
  const [dueDate, setDueDate] = useState("2026-12-15");
  const [lateFine, setLateFine] = useState(500);

  const balance = Math.max(student.fee_total - student.fee_paid, 0);
  const payableBeforeDue = balance > 0 ? balance : student.fee_total;
  const payableAfterDue = payableBeforeDue + lateFine;

  const tuitionSplit = Math.round(payableBeforeDue * 0.8);
  const labExamSplit = payableBeforeDue - tuitionSplit;
  const challanNo = `EV-CHL-2026-${(student.gr_number || "1001").replace(/[^A-Z0-9]/gi, "")}`;

  const copies = [
    { key: "bank", label: t.challan.bankCopy },
    { key: "school", label: t.challan.schoolCopy },
    { key: "student", label: t.challan.studentCopy },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={backHref} className="btn-secondary !text-xs">
            &larr; Back
          </Link>
          <LanguageSwitcher />
        </div>
        <PrintButton label={t.challan.printChallan} className="btn !text-xs" />
      </div>

      {/* Quick Challan Controls */}
      <div className="card grid gap-3 sm:grid-cols-3 print:hidden">
        <div>
          <label className="text-[11px] font-semibold text-slate-500">Billing Month / Term</label>
          <input value={month} onChange={(e) => setMonth(e.target.value)} className="inp mt-1 !py-1.5 !text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-500">{t.challan.dueDate}</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="inp mt-1 !py-1.5 !text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-500">{t.challan.lateFine} (Rs.)</label>
          <input
            type="number"
            min={0}
            value={lateFine}
            onChange={(e) => setLateFine(Math.max(0, Number(e.target.value || 0)))}
            className="inp mt-1 !py-1.5 !text-xs"
          />
        </div>
      </div>

      {/* 3-Copy Side-by-Side Printable Bank Fee Challan */}
      <div className="grid gap-3 md:grid-cols-3 print:grid-cols-3 print:gap-2">
        {copies.map((copy) => (
          <div
            key={copy.key}
            className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 text-xs shadow-sm print:p-3 print:text-[10px]"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                <EduVistaLogo compact />
                <span className="rounded-md bg-navy px-2 py-1 text-[10px] font-extrabold text-gold">
                  {copy.label}
                </span>
              </div>

              <div className="text-center">
                <p className="text-xs font-extrabold uppercase text-navy">{t.challan.title}</p>
                <p className="text-[11px] font-semibold text-brand">{month}</p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                <div>
                  <span className="text-slate-400">Challan #</span>
                  <p className="font-bold text-ink">{challanNo}</p>
                </div>
                <div>
                  <span className="text-slate-400">{t.challan.dueDate}</span>
                  <p className="font-bold text-rose-600">{dueDate}</p>
                </div>
                <div>
                  <span className="text-slate-400">{t.challan.grNumber}</span>
                  <p className="font-bold text-navy">{student.gr_number}</p>
                </div>
                <div>
                  <span className="text-slate-400">{t.challan.classLabel}</span>
                  <p className="font-bold text-ink">{student.class_name}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Student Name</span>
                  <p className="font-bold text-ink">{student.full_name}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">{t.challan.fatherName}</span>
                  <p className="font-semibold text-slate-700">{student.father_name}</p>
                </div>
              </div>

              <table className="w-full text-[11px]">
                <thead className="border-b border-slate-200 text-slate-400">
                  <tr>
                    <th className="py-1 text-left">Particulars</th>
                    <th className="py-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1.5">Tuition & Campus Fee</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">Rs. {tuitionSplit.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5">Lab / Exam / Utility</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">Rs. {labExamSplit.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-bold text-navy">{t.challan.payableBefore}</td>
                    <td className="py-1.5 text-right font-extrabold text-navy tabular-nums">
                      Rs. {payableBeforeDue.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500">{t.challan.lateFine}</td>
                    <td className="py-1.5 text-right font-semibold text-amber-700 tabular-nums">
                      + Rs. {lateFine.toLocaleString()}
                    </td>
                  </tr>
                  <tr className="bg-amber-50/70">
                    <td className="px-1 py-1.5 font-bold text-rose-700">{t.challan.payableAfter}</td>
                    <td className="px-1 py-1.5 text-right font-extrabold text-rose-700 tabular-nums">
                      Rs. {payableAfterDue.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-2 text-[10px] text-slate-700">
                <p className="font-bold text-navy">{t.challan.paymentMethods}</p>
                <p>HBL / Meezan Bank: 0109-79001234-03</p>
                <p>JazzCash / Easypaisa / Raast: 0300-1234567</p>
                <p className="text-[9px] text-slate-500">Submit TID reference in Student/Parent Portal.</p>
              </div>
            </div>

            <div className="mt-6 flex items-end justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-500">
              <span>Bank Stamp & Teller</span>
              <span>Authorized Officer</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
