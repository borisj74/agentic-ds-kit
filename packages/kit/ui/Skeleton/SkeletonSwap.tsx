"use client";

import { useState, type ReactNode } from "react";
import motion from "../shared/motion.module.css";

/**
 * Skeleton's handoff: shows the placeholder while loading, then the children. Only when loading
 * turns off while on screen do the children arrive in a fade-in wrapper; content that renders
 * loaded from the start stays bare, so its markup is unchanged.
 */
export function SkeletonSwap({
  loading,
  placeholder,
  children,
}: {
  loading: boolean;
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const [was, setWas] = useState(loading);
  const [revealed, setRevealed] = useState(false);
  if (loading !== was) {
    setWas(loading);
    setRevealed(!loading);
  }
  if (loading) return <>{placeholder}</>;
  return revealed ? <div className={motion.fadeIn}>{children}</div> : <>{children}</>;
}
