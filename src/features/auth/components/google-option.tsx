import { connection } from "next/server";

import { GoogleButton } from "./google-button";

// Decided at request time, so adding the credentials does not need a rebuild.
export async function GoogleOption() {
  await connection();
  return process.env.GOOGLE_CLIENT_ID ? <GoogleButton /> : null;
}
