"use client";

import dynamic from "next/dynamic";

/**
 * Agentation feedback toolbar for local development only. The import sits behind a
 * NODE_ENV check that the bundler folds at build time, so production builds drop it.
 */
const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false })
    : () => null;

export function DevFeedback() {
  return <Agentation />;
}
