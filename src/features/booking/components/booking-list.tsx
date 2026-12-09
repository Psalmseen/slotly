import Link from "next/link";

import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import { CancelBooking } from "./cancel-booking";
import { LocalTime } from "./local-time";

type Booking = {
  id: string;
  startsAt: Date;
  status: "confirmed" | "cancelled" | "completed" | "no_show";
  priceCents: number;
  serviceName: string;
  staffName: string;
  customerName: string;
};

const STATUS = {
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "Did not attend",
};

type Props = {
  title: string;
  empty: string;
  bookings: Booking[];
  viewer: "customer" | "admin";
  /** Offer cancel (and, for customers, reschedule). */
  actions?: boolean;
};

export function BookingList({ title, empty, bookings, viewer, actions }: Props) {
  const { timeZone, currency } = getBusiness();

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {bookings.length === 0 && <p>{empty}</p>}
      <ul className="divide-foreground/10 flex flex-col divide-y">
        {bookings.map((booking) => {
          const who = {
            customer: `with ${booking.staffName}`,
            admin: `for ${booking.customerName} with ${booking.staffName}`,
          }[viewer];
          const what = `${booking.serviceName} ${who}`;

          return (
            <li key={booking.id} className="flex flex-col gap-1 py-3">
              <p className="font-medium">{what}</p>
              <p className="text-sm opacity-70">
                {/* Customers see their own time zone; admins see the business's. */}
                {viewer === "customer" ? (
                  <LocalTime iso={booking.startsAt.toISOString()} fallback={timeZone} />
                ) : (
                  formatDateTime(booking.startsAt, timeZone)
                )}
                {" · "}
                {formatPrice(booking.priceCents, currency)}
                {!actions && ` · ${STATUS[booking.status]}`}
              </p>
              {actions && (
                <div className="flex items-start gap-4">
                  {viewer === "customer" && (
                    <Link
                      href={`/account/bookings/${booking.id}/reschedule`}
                      className="text-sm underline"
                    >
                      Reschedule<span className="sr-only"> {what}</span>
                    </Link>
                  )}
                  {viewer === "customer" && (
                    // A plain link: this is a file download.
                    <a
                      href={`/account/bookings/${booking.id}/calendar`}
                      className="text-sm underline"
                    >
                      Add to calendar<span className="sr-only"> {what}</span>
                    </a>
                  )}
                  <CancelBooking bookingId={booking.id} what={what} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
