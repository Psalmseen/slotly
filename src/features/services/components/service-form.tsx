"use client";

import { ActionForm, fieldValue } from "@/components/action-form";
import { Field } from "@/components/field";
import type { FormState } from "@/lib/form";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  currency: string;
  submitLabel: string;
  service?: {
    id: string;
    name: string;
    description: string;
    durationMinutes: number;
    bufferMinutes: number;
    price: string;
    active: boolean;
  };
};

export function ServiceForm({ action, currency, submitLabel, service }: Props) {
  return (
    <ActionForm action={action} submitLabel={submitLabel}>
      {(state) => (
        <>
          {service && <input type="hidden" name="id" value={service.id} />}
          <Field
            label="Name"
            defaultValue={fieldValue(state, "name", service?.name)}
            error={state.errors?.name}
            name="name"
          />
          <Field
            label="Description"
            defaultValue={fieldValue(state, "description", service?.description)}
            error={state.errors?.description}
            name="description"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Duration (minutes)"
              type="number"
              step={5}
              min={5}
              defaultValue={fieldValue(state, "durationMinutes", service?.durationMinutes ?? 30)}
              error={state.errors?.durationMinutes}
              name="durationMinutes"
            />
            <Field
              label="Buffer after (minutes)"
              type="number"
              step={5}
              min={0}
              defaultValue={fieldValue(state, "bufferMinutes", service?.bufferMinutes ?? 0)}
              error={state.errors?.bufferMinutes}
              name="bufferMinutes"
            />
            <Field
              label={`Price (${currency})`}
              inputMode="decimal"
              defaultValue={fieldValue(state, "price", service?.price)}
              error={state.errors?.price}
              name="price"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="active"
              defaultChecked={
                state.values ? state.values.active === "on" : (service?.active ?? true)
              }
            />
            Customers can book this service
          </label>
        </>
      )}
    </ActionForm>
  );
}
