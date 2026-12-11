// A few line icons, drawn inline so there is nothing extra to download. Decorative only.
const PATHS = {
  shield: "M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.500-7-5.500-7-10V6l7-3zm-3 9l2 2 4-4",
  bell: "M6 9a6 6 0 1112 0c0 5 2 6 2 7H4c0-1 2-2 2-7zm4 10.500a2 2 0 004 0",
  calendar:
    "M7 3v4m10-4v4M4 10h16M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z",
  clock: "M12 7v5l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8c.8-3.500 3.600-5 7-5s6.200 1.500 7 5",
  users:
    "M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zm-6 9c.6-3.300 3-5 6-5s5.400 1.700 6 5m1-15.500a3.500 3.500 0 010 6.600m2 3.900c1.700.8 2.700 2.500 3 5",
  tag: "M4 12V5a1 1 0 011-1h7l8 8-8 8-8-8zm4.500-3.500h.01",
  check: "M5 12.500l4.500 4.500L19 7.500",
  arrow: "M5 12h14m-6-6l6 6-6 6",
  chevron: "M9 6l6 6-6 6",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** An icon on a soft square of the accent colour. */
export function IconTile({ name, className = "size-11" }: { name: IconName; className?: string }) {
  return (
    <span
      aria-hidden
      className={`bg-accent-soft text-accent-text grid shrink-0 place-items-center rounded-xl ${className}`}
    >
      <Icon name={name} />
    </span>
  );
}
