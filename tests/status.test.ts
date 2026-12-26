import { describe, expect, it } from "vitest";
import { calculateStatus } from "@/lib/status";

const status = (value: number | null, refLow: number | null, refHigh: number | null) =>
  calculateStatus({ value, refLow, refHigh });

describe("calculateStatus", () => {
  it.each([
    [10.2, 12, 15.5, "LOW"],
    [13, 12, 15.5, "NORMAL"],
    [16, 12, 15.5, "HIGH"],
    [11.99, 12, 15.5, "LOW"],
    [15.51, 12, 15.5, "HIGH"],
  ])("%s in %s-%s is %s", (value, low, high, expected) => {
    expect(status(value, low, high)).toBe(expected);
  });

  it("counts both limits as inside the range", () => {
    expect(status(12, 12, 15.5)).toBe("NORMAL");
    expect(status(15.5, 12, 15.5)).toBe("NORMAL");
  });

  it("treats zero as a real value and a real limit", () => {
    expect(status(0, 1, 5)).toBe("LOW");
    expect(status(0, 0, 5)).toBe("NORMAL");
    expect(status(1, 0, 0)).toBe("HIGH");
  });

  it("is UNKNOWN without a range, however extreme the value", () => {
    expect(status(0.1, null, null)).toBe("UNKNOWN");
    expect(status(99999, null, null)).toBe("UNKNOWN");
  });

  it("is UNKNOWN without a value", () => {
    expect(status(null, 12, 15.5)).toBe("UNKNOWN");
    expect(status(null, null, null)).toBe("UNKNOWN");
  });

  it("never says NORMAL when only one limit is known", () => {
    expect(status(13, 12, null)).toBe("UNKNOWN");
    expect(status(13, null, 15.5)).toBe("UNKNOWN");
    expect(status(12, 12, null)).toBe("UNKNOWN");
  });

  it("still reports a value beyond the one known limit", () => {
    expect(status(11, 12, null)).toBe("LOW");
    expect(status(16, null, 15.5)).toBe("HIGH");
  });

  it("is UNKNOWN for a reversed range or non-finite numbers", () => {
    expect(status(13, 15.5, 12)).toBe("UNKNOWN");
    expect(status(NaN, 12, 15.5)).toBe("UNKNOWN");
    expect(status(Infinity, 12, 15.5)).toBe("UNKNOWN");
    expect(status(13, NaN, 15.5)).toBe("UNKNOWN");
    expect(status(13, 12, Infinity)).toBe("UNKNOWN");
  });
});
