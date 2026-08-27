import { join } from "node:path";
import { DEFAULT_DB_PATH, openDb } from "./db";
import { getHabitStats, recordCheckin, todayLocal } from "./checkins";
import { archiveHabit, createHabit, listHabits } from "./habits";

const PUBLIC_DIR = join(import.meta.dir, "..", "public");

// Allowlisted static assets; everything else under / is a 404.
const STATIC_FILES: Record<string, string> = {
  "/": "index.html",
  "/app.js": "app.js",
  "/style.css": "style.css",
};

export interface ServerOptions {
  port: number;
  dbPath: string;
}

export interface CadenceServer {
  port: number;
  stop: () => void;
}

export function startServer(options: ServerOptions): CadenceServer {
  const db = openDb(options.dbPath);
  const server = Bun.serve({
    port: options.port,
    async fetch(req) {
      const url = new URL(req.url);
      const { pathname } = url;
      const { method } = req;

      if (method === "GET" && pathname === "/api/health") {
        return Response.json({ status: "ok" });
      }

      if (method === "POST" && pathname === "/api/habits") {
        let body: unknown;
        try {
          body = await req.json();
        } catch {
          return Response.json({ error: "invalid JSON body" }, { status: 400 });
        }
        const name = (body as { name?: unknown } | null)?.name;
        const result = createHabit(db, name);
        if (!result.ok) {
          return Response.json({ error: result.error }, { status: 400 });
        }
        return Response.json(result.habit, { status: 201 });
      }

      if (method === "GET" && pathname === "/api/habits") {
        const includeArchived = url.searchParams.get("all") === "1";
        return Response.json(
          listHabits(db, { includeArchived, today: todayLocal() }),
        );
      }

      const habitAction = pathname.match(/^\/api\/habits\/(\d+)\/(\w+)$/);
      if (habitAction) {
        const habitId = Number(habitAction[1]);
        const action = habitAction[2];

        if (method === "POST" && action === "archive") {
          const habit = archiveHabit(db, habitId);
          if (!habit) {
            return Response.json({ error: "habit not found" }, { status: 404 });
          }
          return Response.json(habit);
        }

        if (method === "GET" && action === "stats") {
          const stats = getHabitStats(db, habitId, todayLocal());
          if (!stats) {
            return Response.json({ error: "habit not found" }, { status: 404 });
          }
          return Response.json(stats);
        }

        if (method === "POST" && action === "checkins") {
          const raw = await req.text();
          let body: unknown = {};
          if (raw.trim() !== "") {
            try {
              body = JSON.parse(raw);
            } catch {
              return Response.json(
                { error: "invalid JSON body" },
                { status: 400 },
              );
            }
          }
          const date = (body as { date?: unknown } | null)?.date;
          const result = recordCheckin(db, habitId, date);
          if (!result.ok) {
            return Response.json(
              { error: result.error },
              { status: result.status },
            );
          }
          return Response.json(result.checkin, {
            status: result.created ? 201 : 200,
          });
        }
      }

      const staticFile = STATIC_FILES[pathname];
      if (method === "GET" && staticFile) {
        return new Response(Bun.file(join(PUBLIC_DIR, staticFile)));
      }

      return Response.json({ error: "not found" }, { status: 404 });
    },
  });

  return {
    // Bun.serve always assigns a TCP port here; undefined only for unix sockets.
    port: server.port!,
    stop: () => {
      server.stop(true);
      db.close();
    },
  };
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  const server = startServer({ port, dbPath: DEFAULT_DB_PATH });
  console.log(`Cadence listening on http://localhost:${server.port}`);
}
