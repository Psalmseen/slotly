// The shared look. Compose these rather than repeating the classes.
const control =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50";

export const primaryClass = `${control} bg-accent text-accent-foreground shadow-md shadow-accent/25 hover:bg-accent-hover`;

/** The main button of a form: full width. */
export const buttonClass = `${primaryClass} w-full`;

export const secondaryButtonClass = `${control} border border-line bg-surface shadow-sm hover:border-accent hover:text-accent-text`;

export const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm shadow-sm transition-colors focus:border-accent aria-invalid:border-red-600";

export const cardClass = "rounded-2xl border border-line bg-surface shadow-sm";

export const linkClass = "font-medium text-accent-text underline-offset-4 hover:underline";

/** A selectable pill. Mark the chosen one with `aria-current`. */
export const chipClass =
  "rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium transition-colors hover:border-accent aria-[current]:border-accent aria-[current]:bg-accent aria-[current]:text-accent-foreground";

export const titleClass = "text-2xl font-bold tracking-tight sm:text-3xl";

export const sectionTitleClass = "text-lg font-semibold tracking-tight";

export const badgeClass =
  "inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-text";

export const noticeClass =
  "rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm";

/** A card that is also a link or button: lifts when pointed at. */
export const liftClass = `${cardClass} transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-lg`;
