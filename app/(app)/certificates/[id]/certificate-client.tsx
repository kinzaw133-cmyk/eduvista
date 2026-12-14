"use client";

import Link from "next/link";
import { useState } from "react";
import { EduVistaLogo } from "@/components/eduvista-logo";
import { LanguageSwitcher, useLanguage } from "@/components/language-provider";
import { PrintButton } from "@/components/print-button";

type CertType = "slc" | "bonafide" | "character";

interface StudentCertData {
  id: string;
  gr_number: string;
  roll_number: string;
  full_name: string;
  father_name: string;
  gender: string;
  b_form: string;
  father_cnic: string;
  date_of_birth: string;
  admission_date: string;
  class_name: string;
  fee_paid: number;
  fee_total: number;
}

const CERT_TITLES: Record<CertType, { en: string; ur: string; sd: string }> = {
  slc: {
    en: "School Leaving Certificate (SLC)",
    ur: "اسکول چھوڑنے کا سرٹیفکیٹ (SLC)",
    sd: "اسڪول ڇڏڻ جو سرٽيفڪيٽ (SLC)",
  },
  bonafide: {
    en: "Bonafide Student Certificate",
    ur: "بونافائیڈ اسٹوڈنٹ سرٹیفکیٹ",
    sd: "بونافائيڊ شاگرد سرٽيفڪيٽ",
  },
  character: {
    en: "Character & Conduct Certificate",
    ur: "کریکٹر / چال چلن سرٹیفکیٹ",
    sd: "چال چلن ۽ ڪردار جو سرٽيفڪيٽ",
  },
};

export function CertificateClient({
  student,
  initialType,
  backHref,
}: {
  student: StudentCertData;
  initialType: CertType;
  backHref: string;
}) {
  const [certType, setCertType] = useState<CertType>(initialType);
  const [reason, setReason] = useState("Parent Transfer / Higher Studies");
  const [conduct, setConduct] = useState("Excellent");
  const { lang } = useLanguage();

  const duesCleared = student.fee_paid >= student.fee_total;
  const serialNo = `EV-${certType.toUpperCase()}-${student.gr_number || "1001"}`;
  const issuedDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={backHref} className="btn-secondary !text-xs">
            &larr; Back
          </Link>
          <div className="flex rounded-full bg-white p-1 text-xs font-semibold shadow-bento ring-1 ring-slate-200">
            {(["slc", "bonafide", "character"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setCertType(t)}
                className={`rounded-full px-3 py-1 uppercase transition ${
                  certType === t ? "bg-navy text-white" : "text-slate-600 hover:text-ink"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <LanguageSwitcher />
        </div>

        <PrintButton label="Print Official Certificate" className="btn !text-xs" />
      </div>

      {/* Optional Editable Remarks before Printing */}
      <div className="card grid gap-3 sm:grid-cols-2 print:hidden">
        <div>
          <label className="text-[11px] font-semibold text-slate-500">Purpose / Leaving Reason</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} className="inp mt-1 !py-1.5 !text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-500">Moral Conduct / Remarks</label>
          <input value={conduct} onChange={(e) => setConduct(e.target.value)} className="inp mt-1 !py-1.5 !text-xs" />
        </div>
      </div>

      {/* Printable Official Certificate Sheet */}
      <div className="card relative overflow-hidden border-4 border-double border-navy/30 p-8 sm:p-10 print:border-navy">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-navy/15 pb-5">
          <EduVistaLogo showTagline />
          <div className="text-right text-xs">
            <p className="font-bold uppercase tracking-wider text-brand">Sindh Education Registered Campus</p>
            <p className="mt-1 font-semibold text-navy">Certificate No: {serialNo}</p>
            <p className="text-slate-500">Issue Date: {issuedDate}</p>
          </div>
        </div>

        <div className="my-6 text-center space-y-1">
          <span className="inline-block rounded-full bg-navy px-5 py-1.5 text-sm font-extrabold tracking-wide text-gold">
            {CERT_TITLES[certType][lang]}
          </span>
          {lang !== "en" && (
            <p className="text-xs font-semibold text-slate-500">{CERT_TITLES[certType].en}</p>
          )}
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          {certType === "slc" && (
            <p>
              Certified that <strong>{student.full_name}</strong>,{" "}
              {student.gender === "female" ? "Daughter of" : "Son of"}{" "}
              <strong>{student.father_name}</strong>, bearing General Register (GR) No.{" "}
              <strong className="text-navy">{student.gr_number}</strong> and NADRA B-Form No.{" "}
              <strong>{student.b_form || "On Record"}</strong>, was a bonafide student of this institution
              from <strong>{student.admission_date}</strong> in class <strong>{student.class_name}</strong>.
              All school dues up to date stand <strong>{duesCleared ? "CLEARED" : "PARTIAL / CHECK LEDGER"}</strong>.
            </p>
          )}

          {certType === "bonafide" && (
            <p>
              This is to certify that <strong>{student.full_name}</strong>,{" "}
              {student.gender === "female" ? "Daughter of" : "Son of"}{" "}
              <strong>{student.father_name}</strong> (Father CNIC: <strong>{student.father_cnic || "On Record"}</strong>),
              is a regular, bonafide student of <strong>{student.class_name}</strong> for Academic Session{" "}
              <strong>2026–2027</strong> under General Register No.{" "}
              <strong className="text-navy">{student.gr_number}</strong>. This certificate is issued for{" "}
              <strong>{reason}</strong>.
            </p>
          )}

          {certType === "character" && (
            <p>
              Certified that <strong>{student.full_name}</strong>,{" "}
              {student.gender === "female" ? "Daughter of" : "Son of"}{" "}
              <strong>{student.father_name}</strong>, student of <strong>{student.class_name}</strong>{" "}
              (GR No. <strong className="text-navy">{student.gr_number}</strong>), bears an{" "}
              <strong>{conduct}</strong> moral character and disciplined academic record during their stay at
              EduVista Campus. We wish them every success in future endeavors.
            </p>
          )}

          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-slate-400">GR Register No.</span>
              <p className="font-bold text-navy">{student.gr_number}</p>
            </div>
            <div>
              <span className="text-slate-400">Student B-Form #</span>
              <p className="font-bold text-ink">{student.b_form || "—"}</p>
            </div>
            <div>
              <span className="text-slate-400">Father CNIC #</span>
              <p className="font-bold text-ink">{student.father_cnic || "—"}</p>
            </div>
            <div>
              <span className="text-slate-400">Date of Birth</span>
              <p className="font-bold text-ink">{student.date_of_birth || "—"}</p>
            </div>
            <div>
              <span className="text-slate-400">Class / Grade</span>
              <p className="font-bold text-ink">{student.class_name}</p>
            </div>
            <div>
              <span className="text-slate-400">Conduct & Dues</span>
              <p className="font-bold text-emerald-700">
                {conduct} · {duesCleared ? "Dues Cleared" : `Rs. ${student.fee_total - student.fee_paid} Due`}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-3 gap-6 border-t border-slate-200 pt-6 text-center text-xs">
          <div>
            <div className="mx-auto mb-2 h-8 w-32 border-b border-slate-400" />
            <p className="font-bold text-ink">Prepared By (GR Clerk)</p>
          </div>
          <div>
            <div className="mx-auto mb-2 grid h-14 w-28 place-items-center rounded-full border border-dashed border-navy/40 text-[10px] font-bold uppercase text-navy/50">
              Official Stamp
            </div>
          </div>
          <div>
            <div className="mx-auto mb-2 h-8 w-32 border-b border-slate-400" />
            <p className="font-bold text-ink">Principal Signature</p>
          </div>
        </div>
      </div>
    </div>
  );
}
