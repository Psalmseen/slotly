"use client";

import { secondaryButtonClass } from "@/components/ui";
import { authClient } from "../client";

export function SignOutButton() {
  async function signOut() {
    const { error } = await authClient.signOut();
    // A full page load, so nothing cached for a previous user survives.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (!error) window.location.assign("/sign-in");
  }

  return (
    <button type="button" onClick={signOut} className={secondaryButtonClass}>
      Sign out
    </button>
  );
}
