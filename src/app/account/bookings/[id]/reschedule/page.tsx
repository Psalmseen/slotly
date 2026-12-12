import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { cardClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { ConfirmRescheduleForm } from "@/features/booking/components/confirm-forms";
import { LocalTime } from "@/features/booking/components/local-time";
import { SlotPicker } from "@/features/booking/components/slot-picker";
import { WeekLinks } from "@/features/booking/components/week-links";
import { getMyBooking, getWeekSlots, LAST_WEEK, readWeek } from "@/features/booking/queries";
import { getBusiness } from "@/lib/business";

type Props = PageProps<"/account/bookings/[id]/reschedule">;

export const metadata: Metadata = { title: "Reschedule" };

export default function ReschedulePage(props: Props) {
  return (
    <RoleArea role="customer" title="Reschedule">
      <Reschedule {...props} />
    </RoleArea>
  );
}

async function Reschedule({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const booking = await getMyBooking(id);
  if (!booking) notFound();
  if (booking.status !== "confirmed") return <p>This booking can no longer be changed.</p>;

  const week = readWeek(query.week);
  const start =
    typeof query.start === "string" && !Number.isNaN(Date.parse(query.start))
      ? new Date(query.start).toISOString()
      : undefined;
  const { timeZone } = getBusiness();
  const slots = await getWeekSlots({
    staffId: booking.staffId,
    durationMinutes: booking.durationMinutes,
    bufferMinutes: booking.bufferMinutes,
    week,
    ignoreBookingId: booking.id,
  });
  const page = `/account/bookings/${booking.id}/reschedule`;

  return (
    <>
      <p>
        {booking.serviceName} with {booking.staffName}
        <br />
        Now: <LocalTime iso={booking.startsAt.toISOString()} fallback={timeZone} />
      </p>
      {start && (
        <section className={`${cardClass} border-accent p-5 shadow-md`}>
          <ConfirmRescheduleForm
            key={start}
            bookingId={booking.id}
            startsAt={start}
            fallbackZone={timeZone}
          />
        </section>
      )}
      <WeekLinks href={page} week={week} last={LAST_WEEK} />
      <SlotPicker
        slots={slots.filter((slot) => slot !== booking.startsAt.toISOString())}
        fallbackZone={timeZone}
        href={`${page}?week=${week}`}
        selected={start}
      />
    </>
  );
}
