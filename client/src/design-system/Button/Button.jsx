import PropTypes from "prop-types";

import "@design-system/effects/hoverRing.css";
import "@design-system/Button/Button.css";

const BUTTON_VARIANTS = ["primary", "secondary", "destructive"];

// By value, like the size tokens they bind: `64` is the large button, `48` the
// medium one.
const BUTTON_SIZES = ["64", "48"];

/**
 * An explicit action ("Next", "Create the game"…), a native `<button>`
 * (Figma: `Button`).
 *
 * - `primary` is the main action of the screen, only one, in the footer;
 *   `secondary` a complementary action in the content; `destructive` cancels
 *   or stops the game.
 * - `iconLeft` and `iconRight` take an `<Icon>`: absent, nothing is drawn. The
 *   icon is decorative, the label alone names the button.
 *
 * Hover, pressed and focus are browser states, handled in the stylesheet, so
 * none is a prop. The button is never disabled: it stays active and explains
 * what is missing when it is clicked.
 */
const Button = ({
  variant = "primary",
  size = "64",
  iconLeft,
  iconRight,
  children,
  type = "button",
  ...buttonProps
}) => (
  <button
    {...buttonProps}
    type={type}
    className="button hover-ring"
    data-variant={variant}
    data-size={size}
  >
    {iconLeft}
    <span className="button-label">{children}</span>
    {iconRight}
  </button>
);

Button.propTypes = {
  variant: PropTypes.oneOf(BUTTON_VARIANTS),
  size: PropTypes.oneOf(BUTTON_SIZES),
  iconLeft: PropTypes.node,
  iconRight: PropTypes.node,
  type: PropTypes.oneOf(["button", "submit", "reset"]),
  children: PropTypes.node.isRequired,
};

export default Button;
export { BUTTON_VARIANTS, BUTTON_SIZES };
