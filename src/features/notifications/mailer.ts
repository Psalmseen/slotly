import nodemailer from "nodemailer";
import { Resend } from "resend";

import type { Env } from "../../lib/env";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  calendar?: string;
  /** Lets the provider drop a repeat if a send is retried after it had in fact worked. */
  idempotencyKey?: string;
};

export type Mailer = { send(email: Email): Promise<void> };

const calendarFile = (content: string) => ({
  filename: "appointment.ics",
  content,
  contentType: "text/calendar; charset=utf-8",
});

/** Resend when it has a key, otherwise SMTP (the local inbox in development). */
export function createMailer(env: Env): Mailer {
  const from = env.EMAIL_FROM;

  if (env.RESEND_API_KEY) {
    const resend = new Resend(env.RESEND_API_KEY);
    return {
      async send({ calendar, idempotencyKey, ...email }) {
        // `.test` is reserved and never delivers; the demo accounts use it.
        if (email.to.endsWith(".test")) return;
        const { error } = await resend.emails.send(
          {
            ...email,
            from,
            attachments: calendar ? [calendarFile(calendar)] : undefined,
          },
          { idempotencyKey },
        );
        // The SDK reports failures instead of throwing.
        if (error) throw new Error(`Resend: ${error.message}`);
      },
    };
  }

  if (env.SMTP_URL) {
    const transport = nodemailer.createTransport({
      url: env.SMTP_URL,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
    });
    return {
      async send({ to, subject, html, text, calendar }) {
        await transport.sendMail({
          to,
          subject,
          html,
          text,
          from,
          attachments: calendar ? [calendarFile(calendar)] : undefined,
        });
      },
    };
  }

  // Failing loudly keeps messages queued until a provider is configured.
  return {
    async send() {
      throw new Error("No email provider: set RESEND_API_KEY or SMTP_URL.");
    },
  };
}
