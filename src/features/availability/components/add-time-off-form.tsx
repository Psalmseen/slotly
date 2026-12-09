"use client";

import { ActionForm, fieldValue } from "@/components/action-form";
import { Field } from "@/components/field";
import { addTimeOffAction } from "../actions";

export function AddTimeOffForm({ staffId }: { staffId: string }) {
  return (
    <ActionForm action={addTimeOffAction} submitLabel="Add time off">
      {(state) => (
        <>
          <input type="hidden" name="staffId" value={staffId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Starts"
              type="datetime-local"
              defaultValue={fieldValue(state, "startsAt")}
              error={state.errors?.startsAt}
              name="startsAt"
            />
            <Field
              label="Ends"
              type="datetime-local"
              defaultValue={fieldValue(state, "endsAt")}
              error={state.errors?.endsAt}
              name="endsAt"
            />
          </div>
          <Field
            label="Reason (optional)"
            defaultValue={fieldValue(state, "reason")}
            error={state.errors?.reason}
            name="reason"
          />
        </>
      )}
    </ActionForm>
  );
}
