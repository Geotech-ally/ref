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
    isAvailable: true,
  },
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => authState.value }));
vi.mock("@/hooks/useAuthDiagnostic", () => ({
  useAuthDiagnostic: (enabled: boolean) => (enabled ? "missing-config" : null),
}));

function renderLogin() {
  return render(
    <MemoryRouter>
      <AdminLogin />
    </MemoryRouter>
  );
}

describe("admin sign-in availability", () => {
  it("still shows the sign-in form when the saved session check fails", () => {
    authState.value = { ...authState.value, error: new Error("profile lookup failed"), isAvailable: true };
    renderLogin();

    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByText(/couldn’t verify your saved session/i)).toBeInTheDocument();
  });

  it("blocks the form and reports a diagnostic when Supabase is not configured", () => {
    authState.value = { ...authState.value, error: new Error("unavailable"), isAvailable: false };
    renderLogin();

    expect(screen.getByRole("heading", { name: /admin sign-in unavailable/i })).toBeInTheDocument();
    expect(screen.getByText(/diagnostic: missing-config/i)).toBeInTheDocument();
  });
});
