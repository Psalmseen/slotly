"use client";

import { ActionForm } from "@/components/action-form";
import { createBookingAction, rescheduleAction } from "../actions";
import { LocalTime, useViewerTimeZone } from "./local-time";

type BookingProps = {
  serviceId: string;
  staffId: string;
  startsAt: string;
  summary: string;
  fallbackZone: string;
};

export function ConfirmBookingForm(props: BookingProps) {
  const timeZone = useViewerTimeZone(props.fallbackZone);
  return (
    <ActionForm action={createBookingAction} submitLabel="Confirm booking">
      {() => (
        <>
          <p>
            {props.summary}
            <br />
            <LocalTime iso={props.startsAt} fallback={props.fallbackZone} />
          </p>
          <input type="hidden" name="serviceId" value={props.serviceId} />
          <input type="hidden" name="staffId" value={props.staffId} />
          <input type="hidden" name="startsAt" value={props.startsAt} />
          <input type="hidden" name="timeZone" value={timeZone} />
        </>
      )}
    </ActionForm>
  );
}

export function ConfirmRescheduleForm(props: {
  bookingId: string;
  startsAt: string;
  fallbackZone: string;
}) {
  return (
    <ActionForm action={rescheduleAction} submitLabel="Move booking">
      {() => (
        <>
          <p>
            New time: <LocalTime iso={props.startsAt} fallback={props.fallbackZone} />
          </p>
          <input type="hidden" name="bookingId" value={props.bookingId} />
          <input type="hidden" name="startsAt" value={props.startsAt} />
        </>
      )}
    </ActionForm>
  );
}
