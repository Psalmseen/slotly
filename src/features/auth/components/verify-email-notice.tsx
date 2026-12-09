"use client";

import { useState } from "react";

import { authClient } from "../client";

export function VerifyEmailNotice({ email }: { email: string }) {
  const [status, setStatus] = useState<string>();

  async function resend() {
    setStatus("Sending…");
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: "/dashboard",
    });
    setStatus(error ? "Could not send it. Try again later." : "Sent. Check your inbox.");
  }

  return (
    <p className="rounded-md border border-amber-600 px-3 py-2 text-sm">
      Please confirm your email address using the link we sent.{" "}
      <button type="button" onClick={resend} className="underline">
        Send it again
      </button>
      <span role="status"> {status}</span>
    </p>
  );
}
