import React, { useRef } from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import { useDismissiblePopover } from "@/hooks/useDismissiblePopover";

import "@design-system/effects/motion.css";
import "@pages/CreateSession/ProviderHint.css";

/**
 * The bubble pointing at the music source of the top bar, which changes it
 * when clicked. A native popover, closed by Escape, a click outside or its
 * button.
 */
const ProviderHint = ({ onDismiss }) => {
  const popover = useRef();

  useDismissiblePopover(popover, onDismiss);

  return (
    <div
      ref={popover}
      popover="manual"
      className="provider-hint"
      role="dialog"
      aria-labelledby="provider-hint-text"
    >
      <p id="provider-hint-text">
        Pour changer de source musicale, clique sur celle-ci.
      </p>
      <Button size="medium" onClick={onDismiss}>
        C’est compris&nbsp;!
      </Button>
    </div>
  );
};

ProviderHint.propTypes = {
  onDismiss: PropTypes.func.isRequired,
};

export { ProviderHint };
