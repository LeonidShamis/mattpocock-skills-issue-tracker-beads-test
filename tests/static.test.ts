import { afterAll, describe, expect, test } from "bun:test";
import { startTestApp } from "./helpers";

describe("static frontend", () => {
  const app = startTestApp();
  afterAll(() => app.cleanup());

  test("GET / serves the dashboard page", async () => {
    const res = await fetch(`${app.baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("add-habit-form");
    expect(html).toContain("habit-list");
    expect(html).toContain("app.js");
  });

  test("GET /app.js serves the frontend script", async () => {
    const res = await fetch(`${app.baseUrl}/app.js`);
    expect(res.status).toBe(200);
    const js = await res.text();
    expect(js).toContain("/api/habits");
  });

  test("the frontend script wires the stats endpoint for streak badges", async () => {
    const res = await fetch(`${app.baseUrl}/app.js`);
    const js = await res.text();
    expect(js).toContain("/stats");
    expect(js).toContain("streak");
  });

  test("GET /style.css serves the stylesheet", async () => {
    const res = await fetch(`${app.baseUrl}/style.css`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/css");
  });
});
