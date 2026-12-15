import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import AdminLogin from "@/pages/admin/AdminLogin";

const authState = vi.hoisted(() => ({
  value: {
    isLoading: false,
    isAuthenticated: false,
    profile: null,
    error: null as Error | null,
    errorCode: null as string | null,
    isAvailable: true,
  },
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => authState.value }));

function renderLogin() {
  return render(
    <MemoryRouter>
      <AdminLogin />
    </MemoryRouter>
  );
}

describe("admin sign-in availability", () => {
  it("still shows the sign-in form when the saved session check fails", () => {
    authState.value = { ...authState.value, error: new Error("profile lookup failed"), errorCode: "network-failure", isAvailable: true };
    renderLogin();

    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByText(/couldn’t verify your saved session/i)).toBeInTheDocument();
    expect(screen.getByText(/diagnostic: network-failure/i)).toBeInTheDocument();
  });

  it("blocks the form and reports the cause when Supabase is not configured", () => {
    authState.value = { ...authState.value, error: new Error("unavailable"), errorCode: "config-missing", isAvailable: false };
    renderLogin();

    expect(screen.getByRole("heading", { name: /admin sign-in unavailable/i })).toBeInTheDocument();
    expect(screen.getByText(/diagnostic: config-missing/i)).toBeInTheDocument();
  });
});
