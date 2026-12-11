import Link from "next/link";
import { secondaryButtonClass } from "@/components/ui";

export function WeekLinks({ href, week, last }: { href: string; week: number; last: number }) {
  const to = (target: number) => `${href}${href.includes("?") ? "&" : "?"}week=${target}`;

  return (
    <nav aria-label="Weeks" className="flex justify-end gap-2">
      {week > 0 ? (
        <Link href={to(week - 1)} className={secondaryButtonClass}>
          Earlier week
        </Link>
      ) : null}
      {week < last && (
        <Link href={to(week + 1)} className={secondaryButtonClass}>
          Later week
        </Link>
      )}
    </nav>
  );
}
