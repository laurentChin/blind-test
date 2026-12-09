import PropTypes from "prop-types";

import "@design-system/effects/hoverRing.css";
import "@design-system/Button/Button.css";

const BUTTON_VARIANTS = ["primary", "secondary", "destructive"];

// The two values of the `Size` property of the Figma component. The stylesheet
// maps each one to its height and text tokens.
const BUTTON_SIZES = ["large", "medium"];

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
  size = "large",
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
