import { describe, expect, it, vi } from "vitest";
import { callModel } from "./call";
import { ProviderError, type ProviderErrorKind } from "./types";

const wait = async () => {};

function failing(kind: ProviderErrorKind, costUsd = 0) {
  return new ProviderError(kind, { costUsd });
}

describe("callModel", () => {
  it("tries once more after a busy signal and adds up both costs", async () => {
    const call = vi
      .fn()
      .mockRejectedValueOnce(failing("unusable", 0.01))
      .mockResolvedValueOnce({ data: "ok", costUsd: 0.02 });
    expect(await callModel(call, { wait })).toEqual({ data: "ok", costUsd: 0.03 });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second failure, with the cost of both", async () => {
    const call = vi.fn().mockRejectedValue(failing("unusable", 0.01));
    await expect(callModel(call, { wait })).rejects.toMatchObject({
      kind: "unusable",
      costUsd: 0.02,
    });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it.each(["timeout", "rejected"] as const)("does not repeat a %s", async (kind) => {
    const call = vi.fn().mockRejectedValue(failing(kind));
    await expect(callModel(call, { wait })).rejects.toMatchObject({ kind });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("does not hide a bug in our own code", async () => {
    const call = vi.fn().mockRejectedValue(new TypeError("bug"));
    await expect(callModel(call, { wait })).rejects.toThrow(TypeError);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("gives every attempt its own deadline", async () => {
    const signals: AbortSignal[] = [];
    const call = async ({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      if (signals.length === 1) throw failing("rate_limited");
      return { costUsd: 0 };
    };
    await callModel(call, { wait, timeoutMs: 1_000 });
    expect(signals[0]).not.toBe(signals[1]);
    expect(signals[1]?.aborted).toBe(false);
  });
});
