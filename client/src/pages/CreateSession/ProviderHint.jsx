import React from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import OverlayPopover from "@design-system/OverlayPopover/OverlayPopover";

import "@pages/CreateSession/ProviderHint.css";

/**
 * The bubble pointing at the music source of the top bar, which changes it
 * when clicked. No veil: the source is not covered, so nothing needs to be
 * lit. The screen shows it only once.
 */
const ProviderHint = ({ onDismiss }) => (
  <OverlayPopover
    className="provider-hint"
    target="button.navigation-top-bar-status"
    onDismiss={onDismiss}
    action={
      <Button size="medium" onClick={onDismiss}>
        C’est compris&nbsp;!
      </Button>
    }
  >
    Pour changer de source musicale, clique sur celle-ci.
  </OverlayPopover>
);

ProviderHint.propTypes = {
  onDismiss: PropTypes.func.isRequired,
};

export { ProviderHint };
