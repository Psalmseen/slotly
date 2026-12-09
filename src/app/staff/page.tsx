import type { Metadata } from "next";
import { RoleArea } from "@/features/auth/components/role-area";
import { Agenda } from "@/features/calendar/components/agenda";
import { BookingDetails } from "@/features/calendar/components/booking-details";
import { Drawer } from "@/features/calendar/components/drawer";
import { MiniCalendar } from "@/features/calendar/components/mini-calendar";
import { TimeGrid } from "@/features/calendar/components/time-grid";
import { Toolbar } from "@/features/calendar/components/toolbar";
import { calendarHref } from "@/features/calendar/href";
import { getMyCalendar } from "@/features/calendar/queries";

export const metadata: Metadata = { title: "My calendar" };

export default function StaffPage({ searchParams }: PageProps<"/staff">) {
  return (
    <RoleArea role="staff" title="My calendar" wide>
      <Calendar searchParams={searchParams} />
    </RoleArea>
  );
}

async function Calendar({ searchParams }: Pick<PageProps<"/staff">, "searchParams">) {
  const calendar = await getMyCalendar(await searchParams);
  if (!calendar) return <p>Your staff profile is not set up yet. Ask an admin to add you.</p>;

  const { view, date, dates, today, selected, now } = calendar;

  return (
    <>
      <div className="grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
        {/* On small screens the appointments come first, then the month picker. */}
        <aside className="order-last md:order-first">
          <MiniCalendar view={view} date={date} today={today} shown={dates} />
        </aside>
        <div className="flex flex-col gap-4">
          <Toolbar view={view} date={date} dates={dates} today={today} />
          <div className="hidden md:block">
            <TimeGrid {...calendar} />
          </div>
          <div className="md:hidden">
            <Agenda {...calendar} />
          </div>
        </div>
      </div>
      {selected && (
        <Drawer key={selected.id} closeHref={calendarHref(view, date)}>
          <BookingDetails booking={selected} now={now} />
        </Drawer>
      )}
    </>
  );
}
