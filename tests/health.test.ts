import { afterAll, describe, expect, test } from "bun:test";
import { startTestApp } from "./helpers";

describe("GET /api/health", () => {
  const app = startTestApp();
  afterAll(() => app.cleanup());

  test("server boots and reports ok", async () => {
    const res = await fetch(`${app.baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
