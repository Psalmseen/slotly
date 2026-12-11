"use client";

import { useState } from "react";

import { noticeClass } from "@/components/ui";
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
    <p className={noticeClass}>
      Please confirm your email address using the link we sent.{" "}
      <button type="button" onClick={resend} className="font-semibold underline">
        Send it again
      </button>
      <span role="status"> {status}</span>
    </p>
  );
}
