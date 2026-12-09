"use client";

import { useEffect } from "react";

import { secondaryButtonClass } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6"
    >
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p>Nothing you entered was necessarily saved. Try again, then check your bookings.</p>
      <div>
        <button type="button" onClick={() => retry()} className={secondaryButtonClass}>
          Try again
        </button>
      </div>
    </main>
  );
}
