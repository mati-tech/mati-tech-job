"use client";

/**
 * Privacy-friendly page-view beacon.
 *
 * Mounted once app-wide. On each route change it sends a `page_view` to the
 * collect endpoint with the path (query/hash stripped), an anonymous visitor id
 * kept in localStorage (cookieless, identifies nobody), and the referrer host
 * only. It honours Do Not Track, guards every browser API, and swallows all
 * errors so it can never affect the page the person is using. Renders nothing.
 */

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { sanitizePath } from "@/lib/analytics";

const VISITOR_KEY = "mtj_vid";

function getVisitorId(): string | null {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      const raw =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      id = raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function referrerHost(): string | null {
  try {
    if (!document.referrer) return null;
    const url = new URL(document.referrer);
    return url.host && url.host !== location.host ? url.host : null;
  } catch {
    return null;
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      const dnt =
        navigator.doNotTrack ??
        (window as unknown as { doNotTrack?: string }).doNotTrack;
      if (dnt === "1" || dnt === "yes") return;
    } catch {
      /* ignore */
    }

    const body = JSON.stringify({
      event: "page_view",
      path: sanitizePath(pathname) ?? "/",
      visitor_id: getVisitorId(),
      referrer_host: referrerHost(),
    });

    try {
      const url = "/api/analytics/collect";
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
      } else {
        void fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* analytics must never break the app */
    }
  }, [pathname]);

  return null;
}
