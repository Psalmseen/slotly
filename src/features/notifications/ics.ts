// A minimal iCalendar (RFC 5545) file for one appointment.
export type CalendarEvent = {
  bookingId: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  /** Calendar apps apply an update only if this is higher than the one they hold. */
  updatedAt: Date;
  organizerEmail: string;
  cancelled: boolean;
};

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");

const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/([;,])/g, "\\$1");

/** Lines may be at most 75 bytes; the rest continues on lines starting with a space. */
function fold(line: string) {
  const parts: string[] = [];
  let part = "";
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 75) {
      parts.push(part);
      part = " ";
      bytes = 1;
    }
    part += character;
    bytes += size;
  }
  return [...parts, part].join("\r\n");
}

export function buildIcs(event: CalendarEvent) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Slotly//Booking//EN",
    `METHOD:${event.cancelled ? "CANCEL" : "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${event.bookingId}@slotly`,
    `SEQUENCE:${Math.floor(event.updatedAt.getTime() / 1000)}`,
    `DTSTAMP:${stamp(event.updatedAt)}`,
    `DTSTART:${stamp(event.startsAt)}`,
    `DTEND:${stamp(event.endsAt)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    `ORGANIZER:mailto:${event.organizerEmail}`,
    `STATUS:${event.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** The address inside "Name <address>", or the whole string. */
export const bareAddress = (from: string) => from.match(/<([^>]+)>/)?.[1] ?? from;
