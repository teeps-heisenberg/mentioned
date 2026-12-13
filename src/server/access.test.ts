import { describe, expect, it } from "vitest";
import { keyCookie, readKey, signKey, viewerOf } from "./access";

const SECRET = "a-test-secret-that-is-long-enough-to-use";
const ID = "00000000-0000-4000-8000-000000000001";
const REPORT = "abcdefghijklmnop";

describe("private links", () => {
  it("reads back the purchase it was made for", () => {
    expect(readKey(signKey(ID, SECRET), SECRET)).toBe(ID);
  });

  it.each([
    ["nothing", null],
    ["a bare purchase id", ID],
    ["an empty signature", `${ID}.`],
    ["another purchase with the same signature", signKey(ID, SECRET).replace("0001", "0002")],
    ["a key made with another secret", signKey(ID, "another-secret")],
    ["a longer key", `${signKey(ID, SECRET)}x`],
  ])("refuses %s", (_name, key) => {
    expect(readKey(key, SECRET)).toBeNull();
  });

  it("opens only the report it was opened for", () => {
    const cookie = keyCookie(REPORT, signKey(ID, SECRET)).split(";")[0] ?? "";
    expect(viewerOf(`a=1; ${cookie}`, REPORT, SECRET).linkPurchaseId).toBe(ID);
    expect(viewerOf(cookie, "qrstuvwxyzabcdef", SECRET).linkPurchaseId).toBeNull();
  });
});
