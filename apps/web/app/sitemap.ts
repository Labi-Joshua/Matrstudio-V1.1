import type { MetadataRoute } from "next";
import { ROUTES } from "../lib/routes";
import { SITE_URL } from "../lib/site";

// Generated once at build time into out/sitemap.xml (required for output: "export").
export const dynamic = "force-static";

/** Public pages only: the landing page and the two legal pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, changeFrequency: "weekly" | "yearly", priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  return [
    page(ROUTES.home, "weekly", 1),
    page(ROUTES.terms, "yearly", 0.3),
    page(ROUTES.privacy, "yearly", 0.3),
  ];
}
