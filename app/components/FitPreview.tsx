"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ComponentGallery.module.css";

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

const SCENE_WIDTH = 352;
const SCENE_HEIGHT = 144;

/** Smallest scale, as a share of the width fit, before a tall preview is cut at the bottom instead. */
const MIN_FIT = 0.45;

/**
 * Scales a live preview to fit its gallery tile. Its own module so the home strip can use it
 * without pulling in the whole component gallery.
 */
export function FitPreview({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: SCENE_HEIGHT, top: false });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const scene = sceneRef.current;
    if (!frame || !scene) return;

    const measure = () => {
      if (frame.clientWidth < 8 || frame.clientHeight < 8) return;
      // The scene lays out at SCENE_WIDTH and grows to its content; offsetHeight ignores the transform.
      const height = Math.max(SCENE_HEIGHT, scene.offsetHeight);
      const byWidth = Math.min(1, frame.clientWidth / SCENE_WIDTH);
      const scale = Math.max(Math.min(byWidth, frame.clientHeight / height), byWidth * MIN_FIT);
      // Still too tall: pin it to the top so only the bottom is cut.
      const top = height * scale > frame.clientHeight + 1;
      setFit((current) =>
        Math.abs(current.scale - scale) < 0.01 && current.height === height && current.top === top
          ? current
          : { scale, height, top },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frameRef} className={cx(styles.previewFrame, fit.top && styles.previewTop)}>
      <div className={styles.previewScale} style={{ width: SCENE_WIDTH * fit.scale, height: fit.height * fit.scale }}>
        <div
          ref={sceneRef}
          className={styles.previewScene}
          style={{ width: SCENE_WIDTH, minHeight: SCENE_HEIGHT, transform: `scale(${fit.scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
