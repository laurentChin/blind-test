import React from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import OverlayPopover from "@design-system/OverlayPopover/OverlayPopover";

import "@pages/EverybodyPlays/SettingsHint.css";

/**
 * The bubble pointing at the settings button of the top bar, which opens them
 * at once, even with the bubble open.
 * The screen shows it only once.
 */
const SettingsHint = ({ onDismiss }) => (
  <OverlayPopover
    className="settings-hint"
    target=".navigation-top-bar .button-icon"
    scrim
    onDismiss={onDismiss}
    action={
      <Button size="medium" onClick={onDismiss}>
        C’est compris&nbsp;!
      </Button>
    }
  >
    Tu peux modifier ici les réglages de ta partie&nbsp;: thème, nombre de
    chansons, délai pour répondre.
  </OverlayPopover>
);

SettingsHint.propTypes = {
  onDismiss: PropTypes.func.isRequired,
};

export { SettingsHint };
