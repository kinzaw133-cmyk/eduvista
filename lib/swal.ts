"use client";

import Swal from "sweetalert2";

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2200,
  timerProgressBar: true,
});

/** Displays a lightweight top-right SweetAlert2 success toast. */
export function toastSuccess(title: string, text?: string) {
  return Toast.fire({
    icon: "success",
    title,
    text,
    iconColor: "#10B981",
  });
}

/** Displays a modal SweetAlert2 error alert. */
export function alertError(title: string, text?: string) {
  return Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonText: "OK",
    confirmButtonColor: "#0B1F44",
  });
}

/** Displays a modal SweetAlert2 info alert. */
export function alertInfo(title: string, text?: string) {
  return Swal.fire({
    icon: "info",
    title,
    text,
    confirmButtonText: "Got it",
    confirmButtonColor: "#0B1F44",
  });
}

/** Opens a SweetAlert2 confirmation popup and returns whether the user confirmed. */
export async function confirmPopup({
  title,
  text,
  confirmText = "Confirm",
  danger = false,
}: {
  title: string;
  text?: string;
  confirmText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const res = await Swal.fire({
    icon: danger ? "warning" : "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Cancel",
    confirmButtonColor: danger ? "#E11D48" : "#0B1F44",
    cancelButtonColor: "#64748B",
    reverseButtons: true,
  });
  return res.isConfirmed;
}
