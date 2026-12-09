import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getOffers } from "@/features/booking/queries";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Book an appointment · Slotly" };

export default function BookPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Book an appointment</h1>
      <Suspense fallback={<p className="opacity-70">Loading services…</p>}>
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
    <ul className="divide-foreground/10 flex flex-col divide-y">
      {offers.map(({ service }) => (
        <li key={service.id} className="flex items-center justify-between gap-4 py-3">
          <div>
            <h2 className="font-medium">{service.name}</h2>
            {service.description && <p className="text-sm">{service.description}</p>}
            <p className="text-sm opacity-70">
              {service.durationMinutes} min · {formatPrice(service.priceCents, currency)}
            </p>
          </div>
          <Link href={`/book/${service.id}`} className="underline">
            Choose<span className="sr-only"> {service.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
