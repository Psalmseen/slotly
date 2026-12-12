import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { cardClass, chipClass, linkClass, titleClass } from "@/components/ui";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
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
    <Suspense fallback={<p className="text-muted">Loading times…</p>}>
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
        <h1 className={titleClass}>{service.name}</h1>
        <p className="text-muted mt-1">
          {service.durationMinutes} min · {formatPrice(service.priceCents, currency)}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* On small screens a chosen time moves the summary above the list. */}
        <aside
          aria-label="Your booking"
          className={`${cardClass} flex flex-col gap-4 p-5 lg:sticky lg:top-24 lg:order-last ${start ? "border-accent order-first shadow-lg" : "order-last"}`}
        >
          <div className="flex items-center gap-3">
            <Avatar name={member.name} className="size-12" />
            <div>
              <p className="font-semibold">{member.name}</p>
              <p className="text-muted text-sm">{service.name}</p>
            </div>
          </div>
          <div className="border-line border-t pt-4">
            {start ? (
              <Confirm
                key={start}
                serviceId={service.id}
                staffId={member.id}
                startsAt={start}
                summary={`${service.name} with ${member.name}`}
                next={`${page}&week=${week}&start=${encodeURIComponent(start)}`}
                fallbackZone={timeZone}
              />
            ) : (
              <p className="text-muted flex items-center gap-2 text-sm">
                <Icon name="clock" className="size-4" />
                Pick a time to continue.
              </p>
            )}
          </div>
        </aside>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Staff" className="flex flex-wrap gap-2">
              {staff.map((person) => (
                <Link
                  key={person.id}
                  href={`/book/${service.id}?staff=${person.id}&week=${week}`}
                  aria-current={person.id === member.id ? "true" : undefined}
                  className={chipClass}
                >
                  {person.name}
                </Link>
              ))}
            </nav>
            <div className="flex-1">
              <WeekLinks href={page} week={week} last={LAST_WEEK} />
            </div>
          </div>
          <SlotPicker
            slots={slots}
            fallbackZone={timeZone}
            href={`${page}&week=${week}`}
            selected={start}
          />
        </div>
      </div>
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
        <Link href={`/sign-in${to}`} className={linkClass}>
          Sign in
        </Link>{" "}
        or{" "}
        <Link href={`/sign-up${to}`} className={linkClass}>
          create an account
        </Link>{" "}
        to book this time.
      </p>
    );
  }
  if (user.role !== "customer") return <p>Sign in with a customer account to book.</p>;
  return <ConfirmBookingForm {...booking} />;
}
