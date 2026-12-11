import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span
        aria-hidden
        className="bg-accent text-accent-foreground grid size-8 place-items-center rounded-lg shadow-sm"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4" strokeLinecap="round" />
        </svg>
      </span>
      Slotly
    </Link>
  );
}
