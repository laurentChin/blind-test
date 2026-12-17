import { useId, useRef } from "react";
import PropTypes from "prop-types";

import { useDismissiblePopover } from "@/hooks/useDismissiblePopover";

import "@design-system/effects/motion.css";
import "@design-system/OverlayPopover/OverlayPopover.css";

// The values of the `Position` property of the Figma component: the place of
// the arrow along the top edge.
const OVERLAY_POPOVER_POSITIONS = ["left", "middle", "right"];

/**
 * A bubble pointing at an element of the screen, above it (Figma:
 * `Overlay/Popover`). Its text is `children`, which names it; `action` is an
 * optional `<Button>` under the text.
 *
 * A native popover, open for as long as it is rendered. It calls `onDismiss`
 * on Escape and on a click outside: the screen then stops rendering it, and
 * decides whether it ever comes back.
 *
 * What it points at is set in CSS, through `className`: `position-anchor`
 * names the element. An element wider than the arrow's usual place is aimed at
 * with `--overlay-popover-arrow-offset`.
 *
 * `target` is the selector of that element. A click on it dismisses the bubble
 * and goes through, so the element acts at once; any other click outside only
 * dismisses the bubble.
 *
 * `scrim` covers the rest of the screen with a veil, which fades in with the
 * bubble.
 */
const OverlayPopover = ({
  position = "right",
  scrim = false,
  target,
  action,
  onDismiss,
  className,
  children,
  ...popoverProps
}) => {
  const popover = useRef();
  const textId = useId();

  useDismissiblePopover(popover, onDismiss, target);

  return (
    // Manual: an automatic popover is closed by any other one opening, such as
    // a toast, and would be gone unseen.
    <div
      {...popoverProps}
      ref={popover}
      popover="manual"
      role="dialog"
      aria-labelledby={textId}
      className={["overlay-popover", className].filter(Boolean).join(" ")}
      data-position={position}
      data-scrim={scrim ? "" : undefined}
    >
      <p id={textId} className="overlay-popover-text">
        {children}
      </p>
      {action}
    </div>
  );
};

OverlayPopover.propTypes = {
  position: PropTypes.oneOf(OVERLAY_POPOVER_POSITIONS),
  scrim: PropTypes.bool,
  target: PropTypes.string,
  action: PropTypes.node,
  onDismiss: PropTypes.func.isRequired,
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export default OverlayPopover;
export { OVERLAY_POPOVER_POSITIONS };
