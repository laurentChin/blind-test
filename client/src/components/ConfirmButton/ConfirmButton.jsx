import React, { useLayoutEffect, useRef } from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import Icon from "@design-system/Icon/Icon";
import { useConfirmAction } from "@/hooks/useConfirmAction";

import "@design-system/effects/motion.css";
import "@components/ConfirmButton/ConfirmButton.css";

// Keeping Enter down repeats the click: it would confirm what it just asked.
const ignoreRepeat = (event) => {
  if (event.repeat) event.preventDefault();
};

/**
 * The red button that stops or leaves a game, and asks for the confirmation
 * itself: the first press shows `confirmLabel`, the second one acts. Left
 * alone, it goes back to `label` after 3 seconds.
 *
 * A cube that rolls forward: its front face asks, its top face confirms. Only
 * the face in sight can be reached.
 */
const ConfirmButton = ({
  label,
  confirmLabel,
  onConfirm,
  "data-testid": testId,
}) => {
  const { run, isArmed } = useConfirmAction();
  const cube = useRef();
  const press = () => run(onConfirm);

  // The focus follows the face in sight, which has it announced, unless it has
  // left the button. Before the browser takes it away from the hidden face.
  useLayoutEffect(() => {
    if (!cube.current.contains(document.activeElement)) return;

    cube.current
      .querySelector("button:not([inert])")
      .focus({ preventScroll: true });
  }, [isArmed]);

  return (
    <div className="confirm-button">
      <div
        ref={cube}
        className="confirm-button-cube"
        data-armed={isArmed || undefined}
        onKeyDown={ignoreRepeat}
      >
        <Button
          variant="destructive"
          data-testid={testId}
          iconLeft={<Icon name="close" />}
          inert={isArmed}
          onClick={press}
        >
          {label}
        </Button>
        <Button
          variant="destructive"
          data-testid={testId && `confirm-${testId}`}
          iconLeft={<Icon name="close" />}
          inert={!isArmed}
          onClick={press}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
};

ConfirmButton.propTypes = {
  label: PropTypes.string.isRequired,
  confirmLabel: PropTypes.string.isRequired,
  onConfirm: PropTypes.func.isRequired,
  "data-testid": PropTypes.string,
};

export default ConfirmButton;
