import { useLayoutEffect } from "react";

export type Theme = "dark";

export function useTheme() {
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#090D16");
  }, []);

  return { theme: "dark" as const };
}
