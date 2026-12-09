import { getMyBooking } from "@/features/booking/queries";
import { bareAddress, buildIcs } from "@/features/notifications/ics";
import { parseEnv } from "@/lib/env";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/account/bookings/[id]/calendar">,
) {
  const { id } = await params;
  const booking = await getMyBooking(id);
  if (!booking || booking.status === "cancelled") {
    return new Response("Not found", { status: 404 });
  }

  const file = buildIcs({
    bookingId: booking.id,
    title: `${booking.serviceName} with ${booking.staffName}`,
    description: "Booked with Slotly",
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    updatedAt: booking.updatedAt,
    organizerEmail: bareAddress(parseEnv(process.env).EMAIL_FROM),
    cancelled: false,
  });
  return new Response(file, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="appointment.ics"',
    },
  });
}
