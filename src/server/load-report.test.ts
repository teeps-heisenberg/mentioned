import { beforeEach, expect, it, vi } from "vitest";
import { loadForVisitor, loadFreeView } from "./load-report";

const call = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ headers: async () => ({ get: () => null }) }));
vi.mock("./services", () => ({ appServices: async () => ({ call, hashSecret: "a".repeat(32) }) }));

beforeEach(() => call.mockReset());

it.each(["(", "(a*)*b", "short", "has%20space%20here", "x".repeat(17)])(
  "finds nothing for %s, without asking the database",
  async (publicId) => {
    expect(await loadForVisitor(publicId)).toBeNull();
    expect(await loadFreeView(publicId)).toBeNull();
    expect(call).not.toHaveBeenCalled();
  },
);
