import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

// Allow crawling of the public marketing/legal pages; keep the authenticated
// app, API and auth routes out of search indexes.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/api/", "/auth/", "/login"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
