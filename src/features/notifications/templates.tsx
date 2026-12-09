import { Body, Button, Container, Head, Heading, Html, Preview, render, Text } from "react-email";

type Message = {
  subject: string;
  heading: string;
  lines: string[];
  action: { label: string; url: string };
};

function Email({ heading, lines, action }: Message) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{lines[0]}</Preview>
      <Body style={{ fontFamily: "Arial, sans-serif", color: "#171717" }}>
        <Container style={{ maxWidth: "32rem", padding: "1.5rem" }}>
          <Heading as="h1" style={{ fontSize: "1.25rem" }}>
            {heading}
          </Heading>
          {lines.map((line) => (
            <Text key={line}>{line}</Text>
          ))}
          <Button
            href={action.url}
            style={{
              backgroundColor: "#171717",
              color: "#ffffff",
              padding: "0.75rem 1rem",
              borderRadius: "6px",
            }}
          >
            {action.label}
          </Button>
        </Container>
      </Body>
    </Html>
  );
}

/** The subject, HTML and plain-text versions of a message. */
export async function renderMessage(message: Message) {
  const email = <Email {...message} />;
  return {
    subject: message.subject,
    html: await render(email),
    text: await render(email, { plainText: true }),
  };
}

export type Kind = "confirmation" | "rescheduled" | "cancelled" | "reminder";

export function bookingMessage(
  kind: Kind,
  details: {
    customerName: string;
    serviceName: string;
    staffName: string;
    startsAt: Date;
    timeZone: string;
    appUrl: string;
  },
): Message {
  const when = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: details.timeZone,
  }).format(details.startsAt);
  const what = `${details.serviceName} with ${details.staffName}`;

  const copy = {
    confirmation: {
      subject: "Booked",
      heading: "Your appointment is booked",
      say: "is booked for",
    },
    rescheduled: { subject: "Moved", heading: "Your appointment has moved", say: "is now on" },
    cancelled: { subject: "Cancelled", heading: "Your appointment is cancelled", say: "on" },
    reminder: { subject: "Reminder", heading: "Your appointment is coming up", say: "is on" },
  }[kind];

  return {
    subject: `${copy.subject}: ${details.serviceName}, ${when}`,
    heading: copy.heading,
    lines: [
      `Hello ${details.customerName},`,
      kind === "cancelled"
        ? `${what} ${copy.say} ${when} has been cancelled.`
        : `${what} ${copy.say} ${when}.`,
    ],
    action: { label: "View my bookings", url: new URL("/account", details.appUrl).href },
  };
}
