import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { Markdown } from "@/components/shared/Markdown";
import { AdminLayout } from "@/pages/admin/AdminLayout";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    isLoading: false,
    isAuthenticated: false,
    profile: null,
    error: null,
    isAvailable: true,
  }),
}));

describe("markdown and admin guard", () => {
  it("renders slugified heading ids for blog table of contents links", () => {
    render(<Markdown content={"## Threat Modeling Basics\n\n### Input Validation"} />);
    expect(screen.getByRole("heading", { name: "Threat Modeling Basics" })).toHaveAttribute(
      "id",
      "threat-modeling-basics"
    );
    expect(screen.getByRole("heading", { name: "Input Validation" })).toHaveAttribute(
      "id",
      "input-validation"
    );
  });

  it("redirects unauthenticated visitors away from /admin to /admin/login", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />} />
            <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByText("Admin Login Screen")).toBeInTheDocument();
  });
});
