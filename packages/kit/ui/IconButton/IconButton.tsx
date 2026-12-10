import { Button } from "../Button";
import type { IconButtonProps } from "./IconButton.types";
import { nisthaAttr } from "../shared/inspect";

export type { IconButtonProps } from "./IconButton.types";

/**
 * A kit Button with an icon and no label. It renders Button, so it looks and behaves the same.
 *
 * The canvas for this component is at tempo/designs/design-system/buttons/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset declaration stay consistent.
 */
export function IconButton({ icon, ariaLabel, ...rest }: IconButtonProps) {
  return <Button {...rest} {...nisthaAttr("iconbutton", rest)} iconStart={icon} ariaLabel={ariaLabel} />;
}
