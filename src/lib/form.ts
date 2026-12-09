import { z } from "zod";

import { DomainError } from "./errors";

export type FormState = {
  /** Increases on every submit, so the form can remount with the right default values. */
  attempt: number;
  success?: string;
  error?: string;
  errors?: Record<string, string>;
  /** What the user typed, returned when the submit failed. */
  values?: Record<string, string | string[]>;
};

export const initialFormState: FormState = { attempt: 0 };

function readForm(formData: FormData, lists: readonly string[]) {
  const values: Record<string, string | string[]> = {};
  for (const [key, value] of formData) {
    // Keys starting with "$" belong to React, not to the form.
    if (!key.startsWith("$") && typeof value === "string") values[key] = value;
  }
  for (const key of lists) {
    values[key] = formData.getAll(key).filter((value) => typeof value === "string");
  }
  return values;
}

/** Validates a submitted form, runs the change and turns failures into messages. */
export async function runForm<Schema extends z.ZodType>(options: {
  previous: FormState;
  formData: FormData;
  schema: Schema;
  lists?: readonly string[];
  success: string;
  run: (data: z.output<Schema>) => Promise<void>;
}): Promise<FormState> {
  const attempt = options.previous.attempt + 1;
  const values = readForm(options.formData, options.lists ?? []);

  const parsed = options.schema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { attempt, errors, values };
  }

  try {
    await options.run(parsed.data);
  } catch (error) {
    if (error instanceof DomainError) return { attempt, error: error.message, values };
    throw error;
  }
  return { attempt, success: options.success };
}
