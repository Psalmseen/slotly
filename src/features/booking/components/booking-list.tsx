import Link from "next/link";

import { badgeClass, cardClass, linkClass, sectionTitleClass } from "@/components/ui";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import { CancelBooking } from "./cancel-booking";
import { DateTile } from "./date-tile";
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
      <h2 className={sectionTitleClass}>{title}</h2>
      {bookings.length === 0 && <p className={`${cardClass} text-muted p-5`}>{empty}</p>}
      <ul className="flex flex-col gap-3">
        {bookings.map((booking) => {
          const who = {
            customer: `with ${booking.staffName}`,
            admin: `for ${booking.customerName} with ${booking.staffName}`,
          }[viewer];
          const what = `${booking.serviceName} ${who}`;

          return (
            <li key={booking.id} className={`${cardClass} flex gap-4 p-4 sm:p-5`}>
              <DateTile
                iso={booking.startsAt.toISOString()}
                timeZone={timeZone}
                viewer={viewer === "customer"}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold">{what}</p>
                  {!actions && <span className={badgeClass}>{STATUS[booking.status]}</span>}
                </div>
                <p className="text-muted text-sm">
                  {/* Customers see their own time zone; admins see the business's. */}
                  {viewer === "customer" ? (
                    <LocalTime iso={booking.startsAt.toISOString()} fallback={timeZone} />
                  ) : (
                    formatDateTime(booking.startsAt, timeZone)
                  )}
                  {" · "}
                  {formatPrice(booking.priceCents, currency)}
                </p>
                {actions && (
                  <div className="border-line mt-2 flex flex-wrap items-start gap-x-5 gap-y-2 border-t pt-3">
                    {viewer === "customer" && (
                      <Link
                        href={`/account/bookings/${booking.id}/reschedule`}
                        className={`${linkClass} text-sm`}
                      >
                        Reschedule<span className="sr-only"> {what}</span>
                      </Link>
                    )}
                    {viewer === "customer" && (
                      // A plain link: this is a file download.
                      <a
                        href={`/account/bookings/${booking.id}/calendar`}
                        className={`${linkClass} text-sm`}
                      >
                        Add to calendar<span className="sr-only"> {what}</span>
                      </a>
                    )}
                    <CancelBooking bookingId={booking.id} what={what} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
