"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** /frame pages are iframe previews inside other pages, so their views would double-count. */
function dropFrameViews(event: BeforeSendEvent) {
  if (!("url" in event)) return event;
  const { pathname } = new URL(event.url, window.location.origin);
  return pathname === "/frame" || pathname.startsWith("/frame/") ? null : event;
}

/** Vercel Web Analytics for nistha.dev: page views and referrers, minus iframe previews. */
export function SiteAnalytics() {
  return <Analytics beforeSend={dropFrameViews} />;
}
