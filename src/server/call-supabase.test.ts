import { beforeEach, describe, expect, it, vi } from "vitest";
import { callSupabase } from "./database";

type Reply = { data: unknown; error: { code: string; message: string } | null };

const rpc = vi.hoisted(() => vi.fn());
vi.mock("./supabase-admin", () => ({ supabaseAdmin: () => ({ rpc }) }));

const ok: Reply = { data: "fine", error: null };
const stalled: Reply = { data: null, error: { code: "", message: "AbortError: aborted" } };
const refused: Reply = { data: null, error: { code: "42883", message: "no such function" } };

/** Answers in this order, and remembers whether each try had a time limit of its own. */
function answer(...replies: Reply[]) {
  const limited: boolean[] = [];
  rpc.mockImplementation(() => {
    const reply = replies[limited.length] ?? stalled;
    limited.push(false);
    const at = limited.length - 1;
    return Object.assign(Promise.resolve(reply), {
      abortSignal(signal: AbortSignal) {
        limited[at] = signal instanceof AbortSignal;
        return Promise.resolve(reply);
      },
    });
  });
  return limited;
}

beforeEach(() => rpc.mockReset());

describe("callSupabase", () => {
  it("asks again when a read stalls, with an early limit on the first try only", async () => {
    const limited = answer(stalled, ok);
    expect(await callSupabase("get_report", { p_public_id: "a" })).toBe("fine");
    expect(limited).toEqual([true, false]);
  });

  it("gives up after the second try", async () => {
    answer(stalled, stalled, ok);
    await expect(callSupabase("get_purchases", {})).rejects.toThrow("get_purchases failed");
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("never repeats a call that changes something", async () => {
    const limited = answer(stalled, ok);
    await expect(callSupabase("create_audit", {})).rejects.toThrow("create_audit failed");
    expect(limited).toEqual([false]);
  });

  it("does not ask again when the database itself said no", async () => {
    answer(refused, ok);
    await expect(callSupabase("get_report", {})).rejects.toThrow("get_report failed");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
