import { cardClass, sectionTitleClass } from "@/components/ui";
import { RemoveButton } from "@/components/remove-button";
import { getBusiness } from "@/lib/business";
import { formatDateTime, minutesToTime, WEEKDAYS } from "@/lib/time";
import { removeRuleAction, removeTimeOffAction } from "../actions";
import { AddRuleForm } from "./add-rule-form";
import { AddTimeOffForm } from "./add-time-off-form";

type Props = {
  staffId: string;
  rules: { id: string; weekday: number; startMinute: number; endMinute: number }[];
  timeOff: { id: string; startsAt: Date; endsAt: Date; reason: string }[];
};

export function ScheduleEditor({ staffId, rules, timeOff }: Props) {
  const { timeZone } = getBusiness();

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4 p-5`}>
        <h2 className={sectionTitleClass}>Weekly hours</h2>
        <p className="text-muted text-sm">Times are in {timeZone}.</p>
        {rules.length === 0 && <p>No working hours yet.</p>}
        <ul className="divide-line flex flex-col divide-y empty:hidden">
          {rules.map((rule) => {
            const label = `${WEEKDAYS[rule.weekday - 1]} ${minutesToTime(rule.startMinute)}–${minutesToTime(rule.endMinute)}`;
            return (
              <li key={rule.id} className="flex justify-between gap-4 py-2 text-sm">
                <span>{label}</span>
                <RemoveButton
                  action={removeRuleAction}
                  name="id"
                  value={rule.id}
                  label="Remove"
                  description={`Remove ${label}`}
                />
              </li>
            );
          })}
        </ul>
        <AddRuleForm staffId={staffId} />
      </section>

      <section className={`${cardClass} flex flex-col gap-4 p-5`}>
        <h2 className={sectionTitleClass}>Time off</h2>
        {timeOff.length === 0 && <p>No time off planned.</p>}
        <ul className="divide-line flex flex-col divide-y empty:hidden">
          {timeOff.map((entry) => {
            const label = `${formatDateTime(entry.startsAt, timeZone)} to ${formatDateTime(entry.endsAt, timeZone)}`;
            return (
              <li key={entry.id} className="flex justify-between gap-4 py-2 text-sm">
                <span>
                  {label}
                  {entry.reason && <span className="text-muted"> · {entry.reason}</span>}
                </span>
                <RemoveButton
                  action={removeTimeOffAction}
                  name="id"
                  value={entry.id}
                  label="Remove"
                  description={`Remove time off ${label}`}
                />
              </li>
            );
          })}
        </ul>
        <AddTimeOffForm staffId={staffId} />
      </section>
    </>
  );
}
