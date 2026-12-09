import type { Metadata } from "next";
import Link from "next/link";

import { RoleArea } from "@/features/auth/components/role-area";
import { createServiceAction } from "@/features/services/actions";
import { ServiceForm } from "@/features/services/components/service-form";
import { getServices } from "@/features/services/queries";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <RoleArea role="admin" title="Services">
      <Services />
    </RoleArea>
  );
}

async function Services() {
  const services = await getServices();
  const { currency } = getBusiness();

  return (
    <>
      {services.length === 0 && <p>No services yet.</p>}
      <ul className="divide-foreground/10 flex flex-col divide-y">
        {services.map((service) => (
          <li key={service.id} className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="font-medium">{service.name}</p>
              <p className="text-sm opacity-70">
                {service.durationMinutes} min · {formatPrice(service.priceCents, currency)}
                {!service.active && " · switched off"}
              </p>
            </div>
            <Link href={`/admin/services/${service.id}`} className="underline">
              Edit<span className="sr-only"> {service.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Add a service</h2>
        <ServiceForm action={createServiceAction} currency={currency} submitLabel="Add service" />
      </section>
    </>
  );
}
