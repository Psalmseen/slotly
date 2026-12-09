"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/** A modal side panel. The native dialog supplies the focus trap and the Escape key. */
export function Drawer({ closeHref, children }: { closeHref: string; children: ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => router.push(closeHref, { scroll: false });

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Next.js may hide this page instead of removing it, so close the modal either way.
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="drawer-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="border-foreground/20 bg-background text-foreground fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-sm overflow-y-auto border-l p-6 backdrop:bg-black/50"
    >
      <button type="button" onClick={close} className="float-right text-sm underline">
        Close
      </button>
      {children}
    </dialog>
  );
}
