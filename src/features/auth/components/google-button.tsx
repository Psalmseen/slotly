"use client";

import { secondaryButtonClass } from "@/components/ui";
import { authClient } from "../client";
import { safeNext } from "../next-path";

export function GoogleButton() {
  return (
    <button
      type="button"
      className={secondaryButtonClass}
      onClick={() =>
        authClient.signIn.social({
          provider: "google",
          callbackURL: safeNext(window.location.search),
          errorCallbackURL: "/sign-in",
        })
      }
    >
      Continue with Google
    </button>
  );
}
