"use client";

import { useActionState, type ReactNode } from "react";

import { initialFormState, type FormState } from "@/lib/form";
import { buttonClass } from "./ui";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  children: (state: FormState) => ReactNode;
};

export function ActionForm({ action, submitLabel, children }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {/* Remounting after each submit applies the new default values, including selects. */}
      <div key={state.attempt} className="flex flex-col gap-3">
        {children(state)}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      )}
      <p role="status" className="text-sm text-green-700 empty:hidden dark:text-green-400">
        {state.success}
      </p>
      <button type="submit" disabled={pending} className={`${buttonClass} sm:w-auto sm:self-start`}>
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

/** What to show in a field: what was just typed if the submit failed, else the saved value. */
export function fieldValue(state: FormState, name: string, saved: string | number = "") {
  const typed = state.values?.[name];
  return typeof typed === "string" ? typed : String(saved);
}
