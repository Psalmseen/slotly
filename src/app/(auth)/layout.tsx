import { Icon, type IconName } from "@/components/icon";
import { SiteHeader } from "@/components/site-header";

const POINTS: { icon: IconName; text: string }[] = [
  { icon: "clock", text: "Book any free time, day or night" },
  { icon: "bell", text: "Get a reminder the day before" },
  { icon: "calendar", text: "Move or cancel in two clicks" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="grid flex-1 lg:grid-cols-2">
        {/* The same deep colours in both themes, so white text always reads well. */}
        <div className="relative hidden flex-col justify-center gap-10 overflow-hidden bg-linear-to-br from-[#4338ca] via-[#4f46e5] to-[#6d28d9] p-16 text-white lg:flex">
          <div
            aria-hidden
            className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="absolute -bottom-32 -left-20 size-80 rounded-full bg-white/10"
          />
          <p className="relative max-w-md text-5xl leading-tight font-bold tracking-tight">
            Your time, booked without the back and forth.
          </p>
          <ul className="relative flex flex-col gap-4 text-lg">
            {POINTS.map((point) => (
              <li key={point.text} className="flex items-center gap-4">
                <span className="grid size-11 place-items-center rounded-xl bg-white/15">
                  <Icon name={point.icon} />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
        </div>
      </main>
    </>
  );
}
