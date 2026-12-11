import React, { useRef } from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import { useDismissiblePopover } from "@/hooks/useDismissiblePopover";

import "@design-system/effects/motion.css";
import "@pages/EverybodyPlays/SettingsHint.css";

/**
 * The bubble pointing at the settings button of the top bar (Figma:
 * `Overlay/Popover` over `Overlay/Scrim`). A native popover, closed by
 * Escape or a click outside; the screen shows it again for each new game.
 */
const SettingsHint = ({ onDiscover, onDismiss }) => {
  const popover = useRef();

  useDismissiblePopover(popover, onDismiss);

  return (
    // Manual: an automatic popover is closed by any other one opening, such as
    // the toasts of the music player, and the hint would be gone unseen.
    <div
      ref={popover}
      popover="manual"
      className="settings-hint"
      role="dialog"
      aria-labelledby="settings-hint-text"
    >
      <p id="settings-hint-text">
        Tu peux modifier ici les réglages de ta partie&nbsp;: thème, nombre de
        chansons, délai pour répondre.
      </p>
      <Button size="medium" onClick={onDiscover}>
        Découvrir les réglages
      </Button>
    </div>
  );
};

SettingsHint.propTypes = {
  onDiscover: PropTypes.func.isRequired,
  onDismiss: PropTypes.func.isRequired,
};

export { SettingsHint };
