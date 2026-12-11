import { useId, type ComponentProps } from "react";

import { inputClass } from "./ui";

type FieldProps = ComponentProps<"input"> & { label: string; name: string; error?: string };

export function Field({ label, name, error, ...props }: FieldProps) {
  // Unique even when Next.js keeps a previous page mounted but hidden.
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
