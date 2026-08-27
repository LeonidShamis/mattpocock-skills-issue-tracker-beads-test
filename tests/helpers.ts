import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer, type CadenceServer } from "../src/server";

export interface TestApp {
  server: CadenceServer;
  baseUrl: string;
  cleanup: () => void;
}

/** Boot the real server on an ephemeral port against a temporary database file. */
export function startTestApp(): TestApp {
  const dir = mkdtempSync(join(tmpdir(), "cadence-test-"));
  const dbPath = join(dir, "test.db");
  const server = startServer({ port: 0, dbPath });
  return {
    server,
    baseUrl: `http://localhost:${server.port}`,
    cleanup: () => {
      server.stop();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** POST /api/habits and return the raw response. */
export function postHabit(app: TestApp, name: unknown): Promise<Response> {
  return fetch(`${app.baseUrl}/api/habits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

/** Create a habit through the API and return the created row. */
export async function createHabit(
  app: TestApp,
  name: string,
): Promise<{ id: number }> {
  const res = await postHabit(app, name);
  return res.json();
}

/** POST a check-in through the API and return the raw response. */
export function postCheckin(
  app: TestApp,
  id: number | string,
  body?: { date?: unknown },
): Promise<Response> {
  return fetch(`${app.baseUrl}/api/habits/${id}/checkins`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * A local date N days ago as YYYY-MM-DD, computed via Intl as an oracle
 * independent of the server's own date formatting.
 */
export function localDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
