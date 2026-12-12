"use client";

import { ActionForm } from "@/components/action-form";
import { setStaffServicesAction } from "../actions";

type Props = {
  staffId: string;
  services: { id: string; name: string; active: boolean }[];
  selected: string[];
};

export function StaffServicesForm({ staffId, services, selected }: Props) {
  return (
    <ActionForm action={setStaffServicesAction} submitLabel="Save services">
      {() => (
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Services this person offers</legend>
          <input type="hidden" name="staffId" value={staffId} />
          {services.map((service) => (
            <label key={service.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="serviceIds"
                value={service.id}
                defaultChecked={selected.includes(service.id)}
              />
              {service.name}
              {!service.active && <span className="text-muted text-sm">(switched off)</span>}
            </label>
          ))}
        </fieldset>
      )}
    </ActionForm>
  );
}
