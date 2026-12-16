"use client";

import { useEffect } from "react";
import docStyles from "./ComponentDoc.module.css";

/**
 * Keeps centred previews on whole device pixels. A preview canvas centres its child, so an odd gap
 * (a 640px component in a 1223px canvas) puts it at x.5, and on 1x screens every 2px icon stroke is
 * split across two pixels and looks soft. This nudges each canvas child by under a pixel with a
 * relative offset (no transform, so no new stacking context or containing block for fixed menus).
 */
export function CanvasPixelSnap() {
  useEffect(() => {
    let frame = 0;
    // The canvas centres its child; a canvasStack inside it centres the component again, so both levels snap.
    const children = () => [
      ...document.querySelectorAll<HTMLElement>(`.${docStyles.canvas} > *, .${docStyles.canvas} > .${docStyles.canvasStack} > *`),
    ];

    const snap = () => {
      frame = 0;
      const dpr = window.devicePixelRatio || 1;
      const items = children();
      for (const item of items) {
        item.style.removeProperty("left");
        item.style.removeProperty("top");
      }
      // Document order: an outer box snaps before the box centred inside it is read.
      for (const item of items) {
        const rect = item.getBoundingClientRect();
        const x = rect.left + window.scrollX;
        const y = rect.top + window.scrollY;
        const isStatic = getComputedStyle(item).position === "static";
        const dx = Math.round(x * dpr) / dpr - x;
        const dy = Math.round(y * dpr) / dpr - y;
        if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) continue;
        if (isStatic) item.style.position = "relative";
        item.style.left = `${dx}px`;
        item.style.top = `${dy}px`;
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(snap);
    };

    const resize = new ResizeObserver(schedule);
    const observe = () => {
      resize.disconnect();
      for (const canvas of document.querySelectorAll<HTMLElement>(`.${docStyles.canvas}`)) resize.observe(canvas);
      for (const item of children()) resize.observe(item);
    };
    // Preview tabs and variants swap the canvas content: observe the new boxes and snap again.
    const mutations = new MutationObserver(() => {
      observe();
      schedule();
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", schedule);
    observe();
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return null;
}
