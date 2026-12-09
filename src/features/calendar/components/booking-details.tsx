import { secondaryButtonClass } from "@/components/ui";
import { setOutcomeAction } from "@/features/booking/actions";
import { CancelBooking } from "@/features/booking/components/cancel-booking";
import type { Outcome } from "@/features/booking/service";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import type { CalendarBooking } from "../service";

const STATUS = {
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No-show",
};

const CHOICES: { outcome: Outcome; label: string }[] = [
  { outcome: "completed", label: "Mark completed" },
  { outcome: "no_show", label: "Mark no-show" },
  { outcome: "confirmed", label: "Undo" },
];

export function BookingDetails({ booking, now }: { booking: CalendarBooking; now: Date }) {
  const { timeZone, currency } = getBusiness();
  const started = booking.startsAt <= now;
  const what = `${booking.serviceName} for ${booking.customerName}`;

  return (
    <div className="flex flex-col gap-4">
      <h2 id="drawer-title" className="text-lg font-semibold">
        {booking.customerName}
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="opacity-60">Service</dt>
        <dd>{booking.serviceName}</dd>
        <dt className="opacity-60">When</dt>
        <dd>{formatDateTime(booking.startsAt, timeZone)}</dd>
        <dt className="opacity-60">Price</dt>
        <dd>{formatPrice(booking.priceCents, currency)}</dd>
        <dt className="opacity-60">Email</dt>
        <dd>
          <a href={`mailto:${booking.customerEmail}`} className="break-all underline">
            {booking.customerEmail}
          </a>
        </dd>
        <dt className="opacity-60">Status</dt>
        <dd role="status">{STATUS[booking.status]}</dd>
      </dl>

      {started && booking.status !== "cancelled" && (
        <div className="flex flex-wrap gap-2">
          {CHOICES.filter((choice) => choice.outcome !== booking.status).map((choice) => (
            <form key={choice.outcome} action={setOutcomeAction}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <input type="hidden" name="outcome" value={choice.outcome} />
              <button type="submit" className={secondaryButtonClass}>
                {choice.label}
              </button>
            </form>
          ))}
        </div>
      )}
      {!started && booking.status === "confirmed" && (
        <CancelBooking bookingId={booking.id} what={what} />
      )}
    </div>
  );
}
