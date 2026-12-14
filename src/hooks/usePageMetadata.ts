import { useEffect } from "react";

export function usePageMetadata({
  title,
  description,
  path = "/",
  noindex = false,
}: {
  title: string;
  description: string;
  path?: string;
  noindex?: boolean;
}) {
  useEffect(() => {
    const rawBaseUrl = import.meta.env.VITE_SITE_URL ?? window.location.origin;
    const baseUrl = rawBaseUrl.replace(/\/+$/, "");
    const normalizedPath = path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
    const canonicalUrl = `${baseUrl}${normalizedPath}`;

    document.title = title;

    const setMeta = (selector: string, content: string, attribute = "content") => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement("meta");
        const key = selector.startsWith("meta[name=") ? "name" : "property";
        const target = selector.slice(selector.indexOf("=") + 1, selector.lastIndexOf("]"));
        element.setAttribute(key, target.replace(/['"]/g, ""));
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, content);
    };

    const setCanonical = (href: string) => {
      let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
      }
      link.setAttribute("href", href);
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:type"]', "website");
    setMeta('meta[name="twitter:card"]', "summary_large_image");
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
    setCanonical(canonicalUrl);

    const existingRobots = document.head.querySelector('meta[name="robots"]');
    if (noindex) {
      setMeta('meta[name="robots"]', "noindex, nofollow");
    } else if (existingRobots) {
      existingRobots.remove();
    }
  }, [description, noindex, path, title]);
}
