/** What still stops customers booking this staff member. Empty means bookable. */
export function bookingBlockers(member: {
  active: boolean;
  services: { active: boolean }[];
  rules: unknown[];
}) {
  const blockers: string[] = [];
  if (!member.active) blockers.push("No longer on the staff");
  if (!member.services.some((service) => service.active)) blockers.push("No active service");
  if (member.rules.length === 0) blockers.push("No working hours");
  return blockers;
}
