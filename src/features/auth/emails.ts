import type { Mailer } from "../notifications/mailer";
import { renderMessage } from "../notifications/templates";

type Link = { to: string; name: string; url: string };

async function send(mailer: Mailer, to: string, message: Parameters<typeof renderMessage>[0]) {
  try {
    await mailer.send({ ...(await renderMessage(message)), to });
  } catch (error) {
    // The account action still succeeds; the person can ask for another email.
    console.error("Could not send an account email", error);
  }
}

export function sendVerification(mailer: Mailer, { to, name, url }: Link) {
  return send(mailer, to, {
    subject: "Confirm your email for Slotly",
    heading: "Confirm your email",
    lines: [`Hello ${name},`, "If you did not create a Slotly account, ignore this message."],
    action: { label: "Confirm my email", url },
  });
}

export function sendPasswordReset(mailer: Mailer, { to, name, url }: Link) {
  return send(mailer, to, {
    subject: "Reset your Slotly password",
    heading: "Reset your password",
    lines: [`Hello ${name},`, "The link works for one hour. If you did not ask, ignore this."],
    action: { label: "Choose a new password", url },
  });
}
