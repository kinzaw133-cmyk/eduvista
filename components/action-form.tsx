"use client";

import { useRef, useState } from "react";
import { alertError, confirmPopup, toastSuccess } from "@/lib/swal";

interface ActionFormProps {
  action: (formData: FormData) => Promise<void>;
  successTitle: string;
  successText?: string;
  resetOnSuccess?: boolean;
  confirmTitle?: string;
  confirmText?: string;
  confirmButtonText?: string;
  danger?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Wraps a Next.js Server Action form with optional SweetAlert2 confirmation and toast feedback. */
export function ActionForm({
  action,
  successTitle,
  successText,
  resetOnSuccess = true,
  confirmTitle,
  confirmText,
  confirmButtonText = "Confirm",
  danger = false,
  className,
  children,
}: ActionFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleAction(formData: FormData) {
    if (busy) return;
    if (confirmTitle) {
      const ok = await confirmPopup({
        title: confirmTitle,
        text: confirmText,
        confirmText: confirmButtonText,
        danger,
      });
      if (!ok) return;
    }

    setBusy(true);
    try {
      await action(formData);
      if (resetOnSuccess) {
        formRef.current?.reset();
      }
      await toastSuccess(successTitle, successText);
    } catch (err) {
      await alertError("Action failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} action={handleAction} className={className}>
      {children}
    </form>
  );
}
