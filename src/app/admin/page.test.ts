import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminCookie } from "@/server/admin";
import AdminPage from "./page";

const WORD = "only-for-this-test-0123456789";
const SECRET = "a".repeat(32);
const state = vi.hoisted(() => ({
  cookie: null as string | null,
  word: undefined as string | undefined,
  call: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => ({ get: () => state.cookie }) }));
vi.mock("@/server/services", () => ({
  appServices: async () => ({
    call: state.call,
    dailyBudget: 5,
    hashSecret: "a".repeat(32),
    adminToken: state.word,
  }),
}));

beforeEach(() => {
  state.cookie = null;
  state.word = WORD;
  vi.spyOn(console, "error").mockImplementation(() => {});
  state.call.mockReset().mockResolvedValue({
    today: 0,
    spent: 0,
    sold: { report: 0, tracker: 0 },
    trackers: 0,
    runs: [],
    models: [],
    reports: [],
  });
});

describe("the costs page", () => {
  it("is not found when no word is set, even with a cookie", async () => {
    state.word = undefined;
    state.cookie = adminCookie("anything", SECRET);
    await expect(AdminPage()).rejects.toThrow("404");
    expect(state.call).not.toHaveBeenCalled();
  });

  it("reads nothing for a visitor who has not signed in", async () => {
    await AdminPage();
    state.cookie = adminCookie("another word entirely", SECRET);
    await AdminPage();
    expect(state.call).not.toHaveBeenCalled();
  });

  it("reads the costs for the owner", async () => {
    state.cookie = adminCookie(WORD, SECRET);
    await AdminPage();
    expect(state.call).toHaveBeenCalledWith("get_costs", { p_days: 30, p_reports: 25 });
  });
});
