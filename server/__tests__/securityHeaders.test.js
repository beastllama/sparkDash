/**
 * CSP and related security headers: applied on every response, including
 * API JSON and the SPA shell, without breaking WebSocket/API/self-hosted assets.
 */
import assert from "node:assert/strict";
import { isolatedConfigEnv } from "./isolatedEnv.js";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";
import { SECURITY_HEADERS, securityHeadersMiddleware } from "../securityHeaders.js";

test("SECURITY_HEADERS declares a CSP that allows the dashboard's runtime needs", () => {
  const csp = SECURITY_HEADERS["Content-Security-Policy"];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /style-src 'self' 'unsafe-inline'/);
  assert.match(csp, /img-src 'self' data: blob:/);
  assert.match(csp, /font-src 'self'/);
  assert.match(csp, /connect-src 'self' ws: wss:/);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(SECURITY_HEADERS["X-Content-Type-Options"], "nosniff");
  assert.equal(SECURITY_HEADERS["X-Frame-Options"], "DENY");
});

test("securityHeadersMiddleware sets every declared header", () => {
  /** @type {Record<string, string>} */
  const headers = {};
  const res = {
    setHeader(name, value) {
      headers[name] = value;
    },
  };
  let nextCalled = false;
  securityHeadersMiddleware({}, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(headers[name], value);
  }
});

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test("live server responses include Content-Security-Policy", async (t) => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "sparkdash-csp-"));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  const sparksPath = path.join(tmp, "sparks.json");
  await writeFile(sparksPath, '{"sparks":[]}\n');
  const port = await freePort();
  const child = spawn(process.execPath, ["server/index.js"], {
    cwd: path.resolve(import.meta.dirname, "../.."),
    env: {
      ...process.env,
      ...isolatedConfigEnv(tmp),
      BIND_HOST: "127.0.0.1",
      PORT: String(port),
      SPARKDASH_TOKEN: "",
      SPARKS_JSON_PATH: sparksPath,
      SETTINGS_JSON_PATH: path.join(tmp, "settings.json"),
      SPARKS_SECRETS_PATH: path.join(tmp, "sparks-secrets.json"),
      SECRETS_KEY_PATH: path.join(tmp, ".secrets-key"),
      LLM_DAILY_JSON_PATH: path.join(tmp, "llm-daily.json"),
      LLM_TOKEN_JSON_PATH: path.join(tmp, "llm-token-totals.json"),
      FLEET_ENERGY_JSON_PATH: path.join(tmp, "fleet-energy.json"),
      FLEET_ENERGY_MONTHLY_JSON_PATH: path.join(tmp, "fleet-energy-monthly.json"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(() => child.kill("SIGTERM"));

  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));
  await Promise.race([
    new Promise((resolve) => {
      const check = () => (output.includes("server listening") ? resolve() : setTimeout(check, 10));
      check();
    }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`server did not start:\n${output}`)), 3_000)
    ),
  ]);
  const base = `http://127.0.0.1:${port}`;

  const auth = await fetch(`${base}/api/auth/status`);
  assert.equal(auth.status, 200);
  assert.equal(auth.headers.get("content-security-policy"), SECURITY_HEADERS["Content-Security-Policy"]);
  assert.equal(auth.headers.get("x-content-type-options"), "nosniff");
  assert.equal(auth.headers.get("x-frame-options"), "DENY");
  assert.equal(auth.headers.get("referrer-policy"), "no-referrer");

  const settings = await fetch(`${base}/api/settings`);
  assert.equal(settings.status, 200);
  assert.equal(
    settings.headers.get("content-security-policy"),
    SECURITY_HEADERS["Content-Security-Policy"]
  );
});
