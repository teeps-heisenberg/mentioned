import { describe, expect, it } from "vitest";
import { z } from "zod";
import { EnvError, parseEnv } from "./env";

const schema = z.object({
  FIRST_KEY: z.string().min(1),
  SECOND_URL: z.url(),
});

describe("parseEnv", () => {
  it("returns the values when every name is set", () => {
    expect(parseEnv(schema, { FIRST_KEY: "a", SECOND_URL: "https://example.com" })).toEqual({
      FIRST_KEY: "a",
      SECOND_URL: "https://example.com",
    });
  });

  it("names every missing variable", () => {
    expect(() => parseEnv(schema, {})).toThrow(EnvError);
    expect(() => parseEnv(schema, {})).toThrow(/FIRST_KEY.*SECOND_URL/);
  });

  it("treats an empty value as missing", () => {
    expect(() => parseEnv(schema, { FIRST_KEY: "", SECOND_URL: "https://example.com" })).toThrow(
      /FIRST_KEY/,
    );
  });

  it("never puts a value in the message", () => {
    try {
      parseEnv(schema, { FIRST_KEY: "a", SECOND_URL: "not-a-url-secret-value" });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toContain("SECOND_URL");
      expect(String(error)).not.toContain("not-a-url-secret-value");
    }
  });
});
