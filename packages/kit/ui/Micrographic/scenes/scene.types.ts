import type { ReactElement } from "react";

export interface SceneDefinition {
  /** Number and three letters shown first in the header. */
  code: string;
  title: string;
  metaStart: string;
  metaEnd: string;
  /** SVG content for a SCENE_WIDTH by SCENE_HEIGHT box. */
  Drawing: () => ReactElement;
}
