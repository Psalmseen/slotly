import type { ReactNode } from "react";

import { Brand } from "./brand";

/** The sticky bar across the top of every page. */
export function HeaderBar({ children }: { children?: ReactNode }) {
  return (
    <header className="border-line bg-surface/80 sticky top-0 z-20 border-b backdrop-blur">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6">
        <Brand />
        {children}
      </div>
    </header>
  );
}
