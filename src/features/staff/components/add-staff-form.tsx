"use client";

import { ActionForm, fieldValue } from "@/components/action-form";
import { Field } from "@/components/field";
import { addStaffAction } from "../actions";

export function AddStaffForm() {
  return (
    <ActionForm action={addStaffAction} submitLabel="Add to staff">
      {(state) => (
        <Field
          label="Email of their account"
          type="email"
          defaultValue={fieldValue(state, "email")}
          error={state.errors?.email}
          name="email"
        />
      )}
    </ActionForm>
  );
}
