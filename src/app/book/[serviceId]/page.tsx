import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser } from "@/features/auth/session";
import { ConfirmBookingForm } from "@/features/booking/components/confirm-forms";
import { SlotPicker } from "@/features/booking/components/slot-picker";
import { WeekLinks } from "@/features/booking/components/week-links";
import { getOffers, getWeekSlots, LAST_WEEK, readWeek } from "@/features/booking/queries";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";

type Props = PageProps<"/book/[serviceId]">;

export const metadata: Metadata = { title: "Choose a time" };

export default function ServiceSlotsPage(props: Props) {
  return (
    <Suspense fallback={<p className="opacity-70">Loading times…</p>}>
      <ServiceSlots {...props} />
    </Suspense>
  );
}

async function ServiceSlots({ params, searchParams }: Props) {
  const { serviceId } = await params;
  const query = await searchParams;
  const offer = (await getOffers()).find(({ service }) => service.id === serviceId);
  if (!offer) notFound();

  const { service, staff } = offer;
  const member = staff.find((person) => person.id === query.staff) ?? staff[0];
  const week = readWeek(query.week);
  const start =
    typeof query.start === "string" && !Number.isNaN(Date.parse(query.start))
      ? new Date(query.start).toISOString()
      : undefined;

  const { timeZone, currency } = getBusiness();
  const slots = await getWeekSlots({
    staffId: member.id,
    durationMinutes: service.durationMinutes,
    bufferMinutes: service.bufferMinutes,
    week,
  });
  const page = `/book/${service.id}?staff=${member.id}`;

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">{service.name}</h1>
        <p className="opacity-70">
          {service.durationMinutes} min · {formatPrice(service.priceCents, currency)}
        </p>
      </div>

      <nav aria-label="Staff" className="flex flex-wrap gap-2">
        {staff.map((person) => (
          <Link
            key={person.id}
            href={`/book/${service.id}?staff=${person.id}&week=${week}`}
            aria-current={person.id === member.id ? "true" : undefined}
            className="border-foreground/20 aria-[current]:bg-foreground aria-[current]:text-background rounded-md border px-3 py-1"
          >
            {person.name}
          </Link>
        ))}
      </nav>

      {start && (
        <section className="border-foreground/20 rounded-md border p-4">
          <Confirm
            key={start}
            serviceId={service.id}
            staffId={member.id}
            startsAt={start}
            summary={`${service.name} with ${member.name}`}
            next={`${page}&week=${week}&start=${encodeURIComponent(start)}`}
            fallbackZone={timeZone}
          />
        </section>
      )}

      <WeekLinks href={page} week={week} last={LAST_WEEK} />
      <SlotPicker
        slots={slots}
        fallbackZone={timeZone}
        href={`${page}&week=${week}`}
        selected={start}
      />
    </>
  );
}

async function Confirm({
  next,
  ...booking
}: Parameters<typeof ConfirmBookingForm>[0] & { next: string }) {
  const user = await getCurrentUser();

  if (!user) {
    const to = `?next=${encodeURIComponent(next)}`;
    return (
      <p>
        <Link href={`/sign-in${to}`} className="underline">
          Sign in
        </Link>{" "}
        or{" "}
        <Link href={`/sign-up${to}`} className="underline">
          create an account
        </Link>{" "}
        to book this time.
      </p>
    );
  }
  if (user.role !== "customer") return <p>Sign in with a customer account to book.</p>;
  return <ConfirmBookingForm {...booking} />;
}
