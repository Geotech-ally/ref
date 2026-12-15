import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultScenario, makeSession, startMockSupabase, type Scenario } from "./mockSupabase";

/**
 * Runs the real AdminLayout / AdminLogin / useAuth / supabase-js against a
 * local mock of the Supabase Auth and REST endpoints, so each failure mode
 * the live site can hit is exercised end to end.
 */

let mock: Awaited<ReturnType<typeof startMockSupabase>>;
let AdminLayout: typeof import("@/pages/admin/AdminLayout").AdminLayout;
let AdminLogin: typeof import("@/pages/admin/AdminLogin").default;
const STORAGE_KEY = "sb-127-auth-token"; // supabase-js: sb-<first host label>-auth-token

beforeAll(async () => {
  mock = await startMockSupabase();
  vi.stubEnv("VITE_SUPABASE_URL", mock.url);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_integration_test");
  ({ AdminLayout } = await import("@/pages/admin/AdminLayout"));
  AdminLogin = (await import("@/pages/admin/AdminLogin")).default;
});
afterAll(async () => {
  await mock.close();
});
beforeEach(() => {
  cleanup();
  localStorage.clear();
  mock.state.requests.length = 0;
});

const live = () => makeSession(3600);
const expired = () => makeSession(-60);

function renderAt(path: string, scenario: Partial<Scenario>, session: ReturnType<typeof makeSession> | null) {
  mock.state.scenario = { ...defaultScenario, ...scenario };
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  const logged: unknown[][] = [];
  vi.spyOn(console, "error").mockImplementation((...args) => void logged.push(args));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<div>DASHBOARD-RENDERED</div>} />
          </Route>
          <Route path="/admin/login" element={<AdminLogin />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return logged;
}

async function settle() {
  await waitFor(
    () => {
      if (screen.queryByText(/Checking admin session/)) throw new Error("still loading");
    },
    { timeout: 6000 }
  );
}
const diagnostic = () => document.body.textContent?.match(/Diagnostic: ([a-z-]+)/)?.[1];
const signInForm = () => screen.queryByRole("heading", { name: "Sign in" });
const sessionStored = () => localStorage.getItem(STORAGE_KEY) !== null;

describe("authorized access", () => {
  it("admin with a valid session reaches the dashboard", async () => {
    renderAt("/admin", {}, live());
    await settle();
    expect(await screen.findByText("DASHBOARD-RENDERED")).toBeInTheDocument();
    expect(mock.state.requests).toContain("GET /auth/v1/user");
    expect(mock.state.requests).toContain("GET /rest/v1/profiles");
  });

  it("editor with a valid session reaches the dashboard", async () => {
    renderAt("/admin", { profile: "editor" }, live());
    expect(await screen.findByText("DASHBOARD-RENDERED")).toBeInTheDocument();
  });

  it("an expired access token is refreshed before access is evaluated", async () => {
    renderAt("/admin", {}, expired());
    expect(await screen.findByText("DASHBOARD-RENDERED")).toBeInTheDocument();
    const calls = mock.state.requests;
    expect(calls.indexOf("POST /auth/v1/token?grant_type=refresh_token")).toBeLessThan(calls.indexOf("GET /rest/v1/profiles"));
  });

  it("waits for session restore and the profile lookup instead of redirecting early", async () => {
    renderAt("/admin", { delayMs: 300 }, live());
    expect(screen.getByText(/Checking admin session/)).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 150));
    expect(screen.getByText(/Checking admin session/)).toBeInTheDocument();
    expect(signInForm()).toBeNull();
    expect(screen.queryByText("DASHBOARD-RENDERED")).toBeNull();
    expect(await screen.findByText("DASHBOARD-RENDERED", undefined, { timeout: 6000 })).toBeInTheDocument();
  });
});

describe("restricted access", () => {
  it("a visitor with no session is sent to the sign-in form", async () => {
    renderAt("/admin", {}, null);
    await settle();
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByText("DASHBOARD-RENDERED")).toBeNull();
  });

  it("a signed-in user with no profile row is refused and told why", async () => {
    renderAt("/admin", { profile: "none" }, live());
    await settle();
    expect(await screen.findByRole("heading", { name: "No admin access for this account" })).toBeInTheDocument();
    expect(diagnostic()).toBe("profile-missing");
    expect(screen.queryByText("DASHBOARD-RENDERED")).toBeNull();
  });
});

describe("invalid and expired sessions", () => {
  it.each([
    ["JWT rejected (401)", { user: "bad_jwt" } as Partial<Scenario>, live],
    ["session revoked (403)", { user: "session_not_found" } as Partial<Scenario>, live],
    ["user deleted (404)", { user: "user_not_found" } as Partial<Scenario>, live],
    ["refresh token rejected", { refresh: "invalid" } as Partial<Scenario>, expired],
  ])("%s: stale session is cleared and the visitor signs in again", async (_name, scenario, session) => {
    renderAt("/admin", scenario, session());
    await settle();
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByText("DASHBOARD-RENDERED")).toBeNull();
    expect(sessionStored()).toBe(false);
  });
});

describe("real failures are identified, not hidden", () => {
  it.each([
    ["profiles table missing -> profile-table-missing", { profile: "missing_table" }, "profile-table-missing"],
    ["RLS / permission denied -> profile-permission-denied", { profile: "rls_denied" }, "profile-permission-denied"],
    ["profile query 500 -> profile-query-failed", { profile: "server_error" }, "profile-query-failed"],
    ["Auth server error -> auth-service-error", { user: "server_error" }, "auth-service-error"],
    ["Supabase unreachable -> network-failure", { network: "down" }, "network-failure"],
    ["publishable key rejected -> api-key-invalid", { apiKey: "invalid" }, "api-key-invalid"],
  ] as Array<[string, Partial<Scenario>, string]>)("%s", async (_name, scenario, code) => {
    const logged = renderAt("/admin", scenario, live());
    await settle();
    expect(await screen.findByRole("heading", { name: "Admin access unavailable" })).toBeInTheDocument();
    expect(diagnostic()).toBe(code);
    expect(screen.queryByText("DASHBOARD-RENDERED")).toBeNull();
    // A transient outage must not destroy a valid session.
    expect(sessionStored()).toBe(true);
    // The failure is logged in production builds too, without secrets.
    const authLogs = logged.filter((args) => String(args[0]).startsWith("[Admin auth]"));
    expect(authLogs.length).toBeGreaterThan(0);
    expect(JSON.stringify(authLogs)).toContain(code);
    expect(JSON.stringify(authLogs)).not.toMatch(/eyJ|sb_publishable/);
  });
});

describe("administrator sign-in", () => {
  function submit(email: string, password: string) {
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: password } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
  }

  it("signing in as an administrator opens the dashboard", async () => {
    renderAt("/admin/login", {}, null);
    await settle();
    submit("owner@example.test", "correct-horse-battery");
    expect(await screen.findByText("DASHBOARD-RENDERED", undefined, { timeout: 6000 })).toBeInTheDocument();
  });

  it("wrong credentials show the generic message", async () => {
    renderAt("/admin/login", { login: "bad" }, null);
    await settle();
    submit("owner@example.test", "wrong-password-1");
    expect(await screen.findByText(/Sign-in could not be completed/)).toBeInTheDocument();
  });

  it.each([
    ["network down is reported as network-failure, not bad credentials", { network: "down" }, "network-failure"],
    ["Auth server error is reported as auth-service-error, not bad credentials", { login: "server_error" }, "auth-service-error"],
    ["publishable key rejected is reported as api-key-invalid, not bad credentials", { apiKey: "invalid" }, "api-key-invalid"],
  ] as Array<[string, Partial<Scenario>, string]>)("%s", async (_n, scenario, code) => {
    renderAt("/admin/login", scenario, null);
    await settle();
    submit("owner@example.test", "correct-horse-battery");
    await waitFor(() => expect(diagnostic()).toBe(code), { timeout: 6000 });
    expect(screen.queryByText(/Sign-in could not be completed/)).toBeNull();
  });
});
