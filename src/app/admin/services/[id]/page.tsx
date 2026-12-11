import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { cardClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { updateServiceAction } from "@/features/services/actions";
import { ServiceForm } from "@/features/services/components/service-form";
import { getService } from "@/features/services/queries";
import { getBusiness } from "@/lib/business";
import { centsToPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Edit service" };

export default function ServicePage({ params }: PageProps<"/admin/services/[id]">) {
  return (
    <RoleArea role="admin" title="Edit service">
      <EditService params={params} />
    </RoleArea>
  );
}

async function EditService({ params }: Pick<PageProps<"/admin/services/[id]">, "params">) {
  const { id } = await params;
  const service = await getService(id);
  if (!service) notFound();

  return (
    <div className={`${cardClass} p-5`}>
      <ServiceForm
        key={service.id}
        action={updateServiceAction}
        currency={getBusiness().currency}
        submitLabel="Save service"
        service={{
          id: service.id,
          name: service.name,
          description: service.description,
          durationMinutes: service.durationMinutes,
          bufferMinutes: service.bufferMinutes,
          price: centsToPrice(service.priceCents),
          active: service.active,
        }}
      />
    </div>
  );
}
