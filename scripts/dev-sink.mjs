#!/usr/bin/env node
/**
 * Local notification sink.
 *
 * The website's notify step POSTs a stored lead to `MITT_NOTIFY_WEBHOOK` and
 * never lets a failure of that call affect the visitor. This is the other end of
 * that call, for development: it accepts the POST, appends it to
 * `var/notifications.jsonl`, and prints one line so you can see the channel
 * working without a mailbox, an app password or a third-party service.
 *
 *   node scripts/dev-sink.mjs            # listens on 8787
 *   PORT=9000 node scripts/dev-sink.mjs
 *
 * It stores exactly what was sent. A real inbox would be a human's, so treat the
 * file as personal data: `var/` is git-ignored, created 0700, file 0600.
 */

import { appendFile, mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const PORT = Number.parseInt(process.env.PORT ?? "8787", 10);
const DIR = path.resolve(process.cwd(), "var");
const FILE = path.join(DIR, "notifications.jsonl");
const MAX_BYTES = 64 * 1024;

await mkdir(DIR, { recursive: true, mode: 0o700 });

const server = createServer((request, response) => {
  /* A GET is a liveness probe: dev-env.sh uses it to decide whether to point
     the notification channel here. */
  if (request.method === "GET") {
    response.writeHead(200, { "content-type": "application/json" }).end('{"ok":true,"service":"mitt-dev-sink"}');
    return;
  }

  if (request.method !== "POST") {
    response.writeHead(405, { allow: "POST" }).end();
    return;
  }

  const chunks = [];
  let size = 0;

  request.on("data", (chunk) => {
    size += chunk.length;
    if (size > MAX_BYTES) {
      request.destroy();
      response.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  });

  request.on("end", async () => {
    const raw = Buffer.concat(chunks).toString("utf8");

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      response.writeHead(400, { "content-type": "application/json" }).end('{"ok":false}');
      return;
    }

    const event = typeof body?.event === "string" ? body.event : "unknown";
    const reference = typeof body?.reference === "string" ? body.reference : "-";

    try {
      await appendFile(FILE, `${JSON.stringify({ at: new Date().toISOString(), event, body })}\n`, {
        encoding: "utf8",
        mode: 0o600,
      });
    } catch (error) {
      response.writeHead(500, { "content-type": "application/json" }).end('{"ok":false}');
      console.error(`[sink] write failed: ${error.message}`);
      return;
    }

    console.log(`[sink] ${event} ${reference}`);
    response.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[sink] listening on http://127.0.0.1:${PORT}/notify  ->  ${FILE}`);
});
