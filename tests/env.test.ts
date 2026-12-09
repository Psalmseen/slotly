import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5434/slotly",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3100",
};

describe("parseEnv", () => {
  it("accepts the required variables", () => {
    expect(parseEnv(valid)).toMatchObject(valid);
  });

  it("names the variable that is missing", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it("rejects a URL for another kind of database", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "mysql://localhost/slotly" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("rejects a short secret", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("treats empty Google variables as not set", () => {
    const env = parseEnv({ ...valid, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" });
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("rejects half of the Google credentials", () => {
    expect(() => parseEnv({ ...valid, GOOGLE_CLIENT_ID: "id" })).toThrow(/Google/);
  });
});
