// @ts-nocheck -- Node-only test helper; the app tsconfig has no @types/node.
import http from "node:http";
import type { AddressInfo } from "node:net";

export type Scenario = {
  login: "ok" | "bad" | "server_error";
  user: "ok" | "bad_jwt" | "session_not_found" | "user_not_found" | "server_error";
  refresh: "ok" | "invalid";
  profile: "admin" | "editor" | "none" | "missing_table" | "rls_denied" | "server_error";
  /** "down" destroys every socket, like an unreachable or paused project. */
  network: "up" | "down";
  /** "invalid" makes every endpoint answer 401 "Invalid API key". */
  apiKey: "ok" | "invalid";
  /** Artificial latency for every response. */
  delayMs: number;
};

export const defaultScenario: Scenario = { login: "ok", user: "ok", refresh: "ok", profile: "admin", network: "up", apiKey: "ok", delayMs: 0 };
export const USER_ID = "22222222-2222-4222-8222-222222222222";

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function fakeJwt(expSeconds: number) {
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER_ID, role: "authenticated", exp: expSeconds })}.sig`;
}
export const authUser = {
  id: USER_ID, aud: "authenticated", role: "authenticated", email: "owner@example.test",
  app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
};
let tokenCounter = 0;
export function makeSession(expiresInSeconds: number) {
  const expires_at = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return {
    access_token: fakeJwt(expires_at), token_type: "bearer", expires_in: expiresInSeconds,
    expires_at, refresh_token: `refresh-token-${++tokenCounter}`, user: authUser,
  };
}
const profileRow = (role: string) => ({
  id: USER_ID, role, full_name: "Test Owner", professional_title: "Dev", short_bio: "bio", long_bio: null,
  location: null, email: "owner@example.test", phone: null, github_url: null, linkedin_url: null,
  other_links: [], avatar_url: null, resume_url: null, is_available: true,
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
});

export async function startMockSupabase() {
  const state = { scenario: { ...defaultScenario } as Scenario, requests: [] as string[] };
  const s0 = { get delayMs() { return state.scenario.delayMs; } };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const key = `${req.method} ${url.pathname}${url.searchParams.get("grant_type") ? `?grant_type=${url.searchParams.get("grant_type")}` : ""}`;
    state.requests.push(key);
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*" });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => setTimeout(() => {
      const s = state.scenario;
      if (s.network === "down") return void req.socket.destroy();
      if (req.method === "OPTIONS") return send(204, undefined);
      if (s.apiKey === "invalid") return send(401, { message: "Invalid API key", hint: "Double check your Supabase `anon` or `service_role` API key." });
      if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
        if (s.login === "server_error") return send(500, { code: 500, error_code: "unexpected_failure", msg: "Database error querying schema" });
        return s.login === "ok" ? send(200, makeSession(3600)) : send(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
      }
      if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "refresh_token") {
        return s.refresh === "ok" ? send(200, makeSession(3600)) : send(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" });
      }
      if (url.pathname === "/auth/v1/user") {
        if (s.user === "ok") return send(200, authUser);
        if (s.user === "bad_jwt") return send(401, { code: 401, error_code: "bad_jwt", msg: "invalid JWT: unable to parse or verify signature" });
        if (s.user === "session_not_found") return send(403, { code: 403, error_code: "session_not_found", msg: "Session from session_id claim in JWT does not exist" });
        if (s.user === "user_not_found") return send(404, { code: 404, error_code: "user_not_found", msg: "User from sub claim in JWT does not exist" });
        return send(500, { code: 500, error_code: "unexpected_failure", msg: "Database error finding user" });
      }
      if (url.pathname === "/auth/v1/logout") return send(204, undefined);
      if (url.pathname === "/rest/v1/profiles") {
        if (s.profile === "admin" || s.profile === "editor") return send(200, [profileRow(s.profile)]);
        if (s.profile === "none") return send(200, []);
        if (s.profile === "missing_table") return send(404, { code: "PGRST205", message: "Could not find the table 'public.profiles' in the schema cache", details: null, hint: null });
        if (s.profile === "rls_denied") return send(403, { code: "42501", message: "permission denied for table profiles", details: null, hint: null });
        return send(500, { code: "XX000", message: "internal error", details: null, hint: null });
      }
      if (url.pathname.startsWith("/rest/v1/")) return send(200, []);
      return send(404, { message: "not mocked" });
    }, s0.delayMs));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  return { url: `http://127.0.0.1:${port}`, state, close: () => new Promise<void>((r) => { server.closeAllConnections?.(); server.close(() => r()); }) };
}
