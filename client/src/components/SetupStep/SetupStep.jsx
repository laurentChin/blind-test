import React from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import Icon from "@design-system/Icon/Icon";

import "@components/SetupStep/SetupStep.css";

/**
 * One screen of the steps before a game: its content runs edge to edge, and its
 * single action stays in a footer at the bottom of the screen. It is a form, so
 * Enter in a field runs the action.
 *
 * The action is never disabled: `onSubmit` explains what is missing. `error` is
 * for what went wrong with the action itself, and is shown above it.
 */
const SetupStep = ({
  className,
  submitLabel,
  submitTestId,
  onSubmit,
  error,
  busy = false,
  children,
}) => (
  <form
    className={["setup-step", className].filter(Boolean).join(" ")}
    noValidate
    onSubmit={(event) => {
      event.preventDefault();
      if (!busy) onSubmit();
    }}
  >
    {children}
    <div className="setup-step-footer">
      {error && (
        <p className="setup-step-error" role="alert">
          <Icon name="warning" size="20" />
          {error}
        </p>
      )}
      <Button type="submit" data-testid={submitTestId} aria-busy={busy}>
        {submitLabel}
      </Button>
    </div>
  </form>
);

SetupStep.propTypes = {
  className: PropTypes.string,
  submitLabel: PropTypes.string.isRequired,
  submitTestId: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  error: PropTypes.string,
  busy: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

export { SetupStep };
