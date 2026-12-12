import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Icon, IconTile } from "@/components/icon";
import { liftClass, primaryClass, titleClass } from "@/components/ui";
import { getOffers } from "@/features/booking/queries";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Book an appointment" };

export default function BookPage() {
  return (
    <>
      <div>
        <h1 className={titleClass}>Book an appointment</h1>
        <p className="text-muted mt-1">Choose a service to see free times.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading services…</p>}>
        <Services />
      </Suspense>
    </>
  );
}

async function Services() {
  const offers = await getOffers();
  if (offers.length === 0) return <p>Nothing can be booked yet. Check back soon.</p>;
  const { currency } = getBusiness();

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {offers.map(({ service, staff }) => (
        <li key={service.id} className={`${liftClass} flex flex-col gap-5 p-6`}>
          <IconTile name="tag" />
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{service.name}</h2>
            {service.description && (
              <p className="text-muted mt-1 text-sm">{service.description}</p>
            )}
            <p className="text-muted mt-3 flex items-center gap-2 text-sm">
              <Icon name="clock" className="size-4" />
              {service.durationMinutes} min
            </p>
            <p className="text-muted mt-1 flex items-center gap-2 text-sm">
              <Icon name="user" className="size-4" />
              {staff.map((person) => person.name).join(", ")}
            </p>
          </div>
          <div className="border-line flex items-center justify-between gap-3 border-t pt-4">
            <p className="text-2xl font-bold tracking-tight">
              {formatPrice(service.priceCents, currency)}
            </p>
            <Link href={`/book/${service.id}`} className={primaryClass}>
              Choose<span className="sr-only"> {service.name}</span>
              <Icon name="arrow" className="size-4" />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
