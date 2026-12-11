/** Initials in a circle. The name is always written next to it, so screen readers skip this. */
export function Avatar({
  name,
  className = "size-9 text-sm",
}: {
  name: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <span
      aria-hidden
      className={`bg-accent-soft text-accent-text grid shrink-0 place-items-center rounded-full font-bold ${className}`}
    >
      {initials}
    </span>
  );
}
