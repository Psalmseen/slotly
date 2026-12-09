"use client";

import { ActionForm } from "@/components/action-form";
import { cancelBookingAction } from "../actions";

export function CancelBooking({ bookingId, what }: { bookingId: string; what: string }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm text-red-700 underline dark:text-red-400">
        Cancel<span className="sr-only"> {what}</span>
      </summary>
      <div className="mt-2">
        <ActionForm action={cancelBookingAction} submitLabel="Yes, cancel it">
          {() => <input type="hidden" name="bookingId" value={bookingId} />}
        </ActionForm>
      </div>
    </details>
  );
}
