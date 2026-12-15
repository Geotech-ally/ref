import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeAll, describe, expect, it, vi } from "vitest";

// Production build without usable Supabase settings (missing): the app must say so.
let AdminLayout: typeof import("@/pages/admin/AdminLayout").AdminLayout;
beforeAll(async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_integration_test");
  ({ AdminLayout } = await import("@/pages/admin/AdminLayout"));
});

describe("admin access with missing Supabase URL", () => {
  it("reports config-missing instead of a generic failure", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <AdminLayout />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByRole("heading", { name: "Admin access unavailable" })).toBeInTheDocument();
    expect(document.body.textContent).toContain("Diagnostic: config-missing");
  });
});
