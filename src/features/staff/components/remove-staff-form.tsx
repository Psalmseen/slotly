"use client";

import { ActionForm } from "@/components/action-form";
import { removeStaffAction } from "../actions";

export function RemoveStaffForm({ staffId, name }: { staffId: string; name: string }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm text-red-700 underline dark:text-red-400">
        Remove {name} from staff
      </summary>
      <div className="mt-2">
        <p className="mb-2 text-sm">Their account becomes a customer account.</p>
        <ActionForm action={removeStaffAction} submitLabel="Yes, remove">
          {() => <input type="hidden" name="staffId" value={staffId} />}
        </ActionForm>
      </div>
    </details>
  );
}
