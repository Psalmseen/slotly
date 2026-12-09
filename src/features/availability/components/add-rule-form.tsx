"use client";

import { useId } from "react";

import { ActionForm, fieldValue } from "@/components/action-form";
import { Field } from "@/components/field";
import { inputClass } from "@/components/ui";
import { WEEKDAYS } from "@/lib/time";
import { addRuleAction } from "../actions";

export function AddRuleForm({ staffId }: { staffId: string }) {
  const dayId = useId();

  return (
    <ActionForm action={addRuleAction} submitLabel="Add hours">
      {(state) => (
        <div className="grid gap-3 sm:grid-cols-3">
          <input type="hidden" name="staffId" value={staffId} />
          <div className="flex flex-col gap-1">
            <label htmlFor={dayId} className="text-sm font-medium">
              Day
            </label>
            <select
              id={dayId}
              name="weekday"
              defaultValue={fieldValue(state, "weekday", 1)}
              className={`${inputClass} bg-background`}
            >
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index + 1}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <Field
            label="From"
            type="time"
            defaultValue={fieldValue(state, "start", "09:00")}
            error={state.errors?.start}
            name="start"
          />
          <Field
            label="To"
            type="time"
            defaultValue={fieldValue(state, "end", "17:00")}
            error={state.errors?.end}
            name="end"
          />
        </div>
      )}
    </ActionForm>
  );
}
