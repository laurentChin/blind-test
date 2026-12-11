import PropTypes from "prop-types";

import Icon from "@design-system/Icon/Icon";

import "@design-system/effects/hoverRing.css";
import "@design-system/effects/motion.css";
import "@design-system/ButtonIconAdd/ButtonIconAdd.css";

/**
 * The "+" button of the avatar grid (Figma: `Button/Icon/Add`): a round button
 * that adds an avatar, with the same size and states as `AvatarSelectable`,
 * and never selected.
 *
 * It is a native `<button>`, and the icon is decorative, which leaves `label`
 * as its whole accessible name: it is required. It holds no state of its own.
 *
 * Its width is fluid, between the 64px and 90px steps of the size scale, and
 * the parent (the grid) gives it the width it fills.
 */
const ButtonIconAdd = ({ label, ...buttonProps }) => (
  <button
    {...buttonProps}
    type="button"
    className="button-icon-add hover-ring"
    aria-label={label}
  >
    <span className="button-icon-add-face">
      <Icon name="add" />
    </span>
    <span className="button-icon-add-ring" aria-hidden="true" />
  </button>
);

ButtonIconAdd.propTypes = {
  label: PropTypes.string.isRequired,
};

export default ButtonIconAdd;
