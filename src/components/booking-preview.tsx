import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { cardClass } from "./ui";

const DAYS = [
  ["Mon", "14"],
  ["Tue", "15"],
  ["Wed", "16"],
  ["Thu", "17"],
  ["Fri", "18"],
];
const TIMES = ["09:00", "09:45", "10:30", "11:15", "13:00", "14:30"];

/** A picture of the booking screen for the home page. Nothing here is interactive. */
export function BookingPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none">
      <div className="bg-accent/30 absolute inset-6 rounded-full blur-3xl" />
      <div className={`${cardClass} relative flex flex-col gap-5 p-6 shadow-2xl`}>
        <div className="flex items-center gap-3">
          <Avatar name="Sam Staff" className="size-12" />
          <div className="flex-1">
            <p className="font-semibold">Consultation</p>
            <p className="text-muted text-sm">with Sam · 30 min</p>
          </div>
          <p className="text-lg font-bold">$30</p>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {DAYS.map(([day, number]) => (
            <div
              key={day}
              className={`rounded-xl border py-2 text-center ${day === "Wed" ? "border-accent bg-accent text-accent-foreground" : "border-line"}`}
            >
              <p className="text-xs">{day}</p>
              <p className="text-lg font-bold">{number}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-sm font-medium">
          {TIMES.map((time) => (
            <div
              key={time}
              className={`rounded-lg border py-2 ${time === "10:30" ? "border-accent bg-accent-soft text-accent-text" : "border-line"}`}
            >
              {time}
            </div>
          ))}
        </div>
        <div className="bg-accent text-accent-foreground rounded-lg py-3 text-center text-sm font-semibold">
          Confirm booking
        </div>
      </div>
      <div
        className={`${cardClass} absolute -bottom-12 -left-2 flex items-center gap-3 px-4 py-3 shadow-xl sm:-left-10`}
      >
        <span className="grid size-9 place-items-center rounded-full bg-green-600 text-white">
          <Icon name="check" />
        </span>
        <div>
          <p className="text-sm font-semibold">You&apos;re booked</p>
          <p className="text-muted text-xs">Wed 16, 10:30</p>
        </div>
      </div>
    </div>
  );
}
