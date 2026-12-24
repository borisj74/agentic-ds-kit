import type { MicrographicProps } from "./Micrographic.types";
import { Badge } from "../Badge";
import { Divider } from "../Divider";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SCENES } from "./scenes";
import { SCENE_HEIGHT, SCENE_WIDTH } from "./scenes/geometry";
import styles from "./Micrographic.module.css";

export type { MicrographicProps, MicrographicScene, MicrographicTone } from "./Micrographic.types";

/**
 * A square technical tile: a code and title, one looping line drawing, and two footer notes. The
 * drawing is decorative (aria-hidden) and fixed per scene; it does not chart real data. To add a
 * scene, add a file in `scenes/`, a line in `scenes/index.ts` and the name in the types and contract.
 */
export function Micrographic({
  scene,
  tone = "auto",
  title,
  live,
  metaStart,
  metaEnd,
  paused = false,
  className,
  ref,
  ...rest
}: MicrographicProps) {
  const { code, Drawing, ...copy } = SCENES[scene];
  return (
    <figure
      {...rest}
      {...nisthaAttr("micrographic", rest)}
      {...(tone === "dark" ? { "data-theme": "dark" } : null)}
      ref={ref}
      className={cx(styles.root, tone === "dark" && styles.dark, paused && styles.paused, className)}
    >
      <figcaption className={styles.header}>
        <span className={styles.code}>{code}</span>
        <span className={styles.title}>{title ?? copy.title}</span>
        {live ? (
          <Badge appearance="outline" size="sm">
            {live}
          </Badge>
        ) : null}
      </figcaption>
      <Divider />
      <div className={styles.graphic} aria-hidden="true">
        <svg className={styles.drawing} viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} fill="none" focusable="false">
          <Drawing />
        </svg>
      </div>
      <div className={styles.footer}>
        <span className={styles.meta}>{metaStart ?? copy.metaStart}</span>
        <span className={styles.meta}>{metaEnd ?? copy.metaEnd}</span>
      </div>
    </figure>
  );
}
