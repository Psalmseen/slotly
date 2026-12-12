import Link from "next/link";
import { Suspense } from "react";

import { BookingPreview } from "@/components/booking-preview";
import { Icon, IconTile, type IconName } from "@/components/icon";
import { SiteHeader } from "@/components/site-header";
import { badgeClass, cardClass, primaryClass, secondaryButtonClass } from "@/components/ui";
import { DemoLogins } from "@/features/demo/demo-logins";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "shield",
    title: "No double booking",
    text: "If two people want the same time, exactly one gets it. The database makes sure.",
  },
  {
    icon: "bell",
    title: "Reminders that arrive",
    text: "Confirmations, changes and a nudge the day before, each with a calendar file.",
  },
  {
    icon: "calendar",
    title: "A calendar for staff",
    text: "Day and week views, time off, and one tap to mark who turned up.",
  },
];

const STEPS = [
  { title: "Pick a service", text: "See what is on offer, how long it takes and what it costs." },
  { title: "Choose a time", text: "Only free times are shown, in your own time zone." },
  { title: "You're done", text: "A confirmation lands in your inbox. Move it any time." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="grid items-center gap-16 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col items-start gap-6">
            <p className={`${badgeClass} gap-2 px-3 py-1`}>
              <span aria-hidden className="bg-accent size-1.5 rounded-full" />
              Appointment booking for small service businesses
            </p>
            <h1 className="text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-7xl">
              Book your next visit <span className="text-accent-text">in seconds</span>
            </h1>
            <p className="text-muted max-w-lg text-lg">
              Pick a service, choose a free time and you are done. Slotly handles the reminders and
              keeps the calendar straight.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/book" className={`${primaryClass} px-6 py-3.5 text-base`}>
                Book an appointment
                <Icon name="arrow" />
              </Link>
              <Link href="/sign-up" className={`${secondaryButtonClass} px-6 py-3.5 text-base`}>
                Create an account
              </Link>
            </div>
          </div>
          <BookingPreview />
        </div>

        <Suspense>
          <DemoLogins />
        </Suspense>

        <section aria-labelledby="how" className="flex flex-col gap-8">
          <h2 id="how" className="text-center text-3xl font-bold tracking-tight">
            Three steps, no phone calls
          </h2>
          <ol className="grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col items-center gap-3 text-center">
                <span
                  aria-hidden
                  className="bg-accent text-accent-foreground shadow-accent/30 grid size-12 place-items-center rounded-full text-lg font-bold shadow-lg"
                >
                  {index + 1}
                </span>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="text-muted max-w-xs text-sm">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <ul className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className={`${cardClass} flex flex-col gap-4 p-6`}>
              <IconTile name={feature.icon} />
              <div>
                <h2 className="font-semibold">{feature.title}</h2>
                <p className="text-muted mt-2 text-sm">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <footer className="border-line text-muted border-t py-8 text-center text-sm">
        Slotly · A portfolio project built with Next.js and PostgreSQL
      </footer>
    </>
  );
}
