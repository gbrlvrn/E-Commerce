// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { memoryLimit, retryMessage } = await import("./rate-limit");

describe("memoryLimit", () => {
  it("allows up to the limit inside the window, then blocks with a retry time", () => {
    const start = 1_000_000;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(memoryLimit("test:a", 3, 60, start + attempt).success).toBe(true);
    }
    const blocked = memoryLimit("test:a", 3, 60, start + 10_000);
    expect(blocked.success).toBe(false);
    expect(blocked.retryAfter).toBe(50);
  });

  it("lets requests through again once the oldest hit leaves the window", () => {
    const start = 2_000_000;
    for (let attempt = 0; attempt < 3; attempt += 1) memoryLimit("test:b", 3, 60, start);
    expect(memoryLimit("test:b", 3, 60, start + 60_001).success).toBe(true);
  });

  it("keeps separate counts per key", () => {
    memoryLimit("test:c", 1, 60, 3_000_000);
    expect(memoryLimit("test:c", 1, 60, 3_000_001).success).toBe(false);
    expect(memoryLimit("test:d", 1, 60, 3_000_001).success).toBe(true);
  });
});

describe("retryMessage", () => {
  it("speaks in seconds, then minutes", () => {
    expect(retryMessage(30)).toBe("Too many attempts. Try again in 30 seconds.");
    expect(retryMessage(61)).toBe("Too many attempts. Try again in 2 minutes.");
    expect(retryMessage(60)).toBe("Too many attempts. Try again in 1 minute.");
  });
});
