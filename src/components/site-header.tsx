import Link from "next/link";

import { HeaderBar } from "./header-bar";
import { secondaryButtonClass } from "./ui";

/** The header for pages anyone can see. */
export function SiteHeader() {
  return (
    <HeaderBar>
      <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
        <Link href="/book" className="text-muted hover:text-foreground px-2 text-sm font-medium">
          Services
        </Link>
        {/* A plain link: /dashboard is a route handler that redirects by role. */}
        <a href="/dashboard" className={secondaryButtonClass}>
          My dashboard
        </a>
      </nav>
    </HeaderBar>
  );
}
