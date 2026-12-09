import Link from "next/link";

export function WeekLinks({ href, week, last }: { href: string; week: number; last: number }) {
  const to = (target: number) => `${href}${href.includes("?") ? "&" : "?"}week=${target}`;

  return (
    <nav aria-label="Weeks" className="flex justify-between">
      {week > 0 ? (
        <Link href={to(week - 1)} className="underline">
          Earlier week
        </Link>
      ) : (
        <span />
      )}
      {week < last && (
        <Link href={to(week + 1)} className="underline">
          Later week
        </Link>
      )}
    </nav>
  );
}
