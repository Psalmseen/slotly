import "server-only";

import { after } from "next/server";

import { getDb } from "@/db";
import { parseEnv } from "@/lib/env";
import { createAuth } from "./server";

let auth: ReturnType<typeof createAuth> | undefined;

// Created on first use, so `next build` needs no secrets.
export function getAuth() {
  return (auth ??= createAuth(getDb(), parseEnv(process.env), {
    defer: (work) => after(() => work),
  }));
}
