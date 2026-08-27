import { describe, expect, test } from "bun:test";
import { computeStreaks } from "../src/streaks";

describe("computeStreaks", () => {
  test("empty history", () => {
    expect(computeStreaks([], "2026-08-27")).toEqual({ current: 0, longest: 0 });
  });

  test("single day checked today", () => {
    expect(computeStreaks(["2026-08-27"], "2026-08-27")).toEqual({
      current: 1,
      longest: 1,
    });
  });

  test("run ending today", () => {
    expect(
      computeStreaks(["2026-08-25", "2026-08-26", "2026-08-27"], "2026-08-27"),
    ).toEqual({ current: 3, longest: 3 });
  });

  test("run ending yesterday is still alive", () => {
    expect(computeStreaks(["2026-08-25", "2026-08-26"], "2026-08-27")).toEqual({
      current: 2,
      longest: 2,
    });
  });

  test("run broken two days ago is dead", () => {
    expect(computeStreaks(["2026-08-24", "2026-08-25"], "2026-08-27")).toEqual({
      current: 0,
      longest: 2,
    });
  });

  test("longest run in the past exceeds the current one", () => {
    expect(
      computeStreaks(
        [
          "2026-08-10",
          "2026-08-11",
          "2026-08-12",
          "2026-08-13",
          "2026-08-26",
          "2026-08-27",
        ],
        "2026-08-27",
      ),
    ).toEqual({ current: 2, longest: 4 });
  });

  test("runs survive month and year boundaries", () => {
    expect(
      computeStreaks(["2025-12-30", "2025-12-31", "2026-01-01"], "2026-01-01"),
    ).toEqual({ current: 3, longest: 3 });
  });
});
