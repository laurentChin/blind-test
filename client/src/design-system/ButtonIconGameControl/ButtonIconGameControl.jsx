import PropTypes from "prop-types";

import Icon from "@design-system/Icon/Icon";

import "@design-system/effects/hoverRing.css";
import "@design-system/ButtonIconGameControl/ButtonIconGameControl.css";

// The icons the Figma component is used with: Pause and Play swap on the left of
// the game screen, Skip sits on the right.
const GAME_CONTROL_ICONS = ["pause", "play", "skip"];

/**
 * A control of the music during a game (Figma: `Button/Icon/GameControl`): a
 * round 56px button of the brand gradient under a white veil.
 *
 * It is a native `<button>`, and the icon is decorative, which leaves `label` as
 * its whole accessible name: it is required. It holds no state: whoever renders
 * it swaps `icon` and `label` between pause and play.
 *
 * Who sees it, and on which screens, is decided by the screens, not here.
 */
const ButtonIconGameControl = ({ icon, label, ...buttonProps }) => (
  <button
    {...buttonProps}
    type="button"
    className="button-icon-game-control hover-ring"
    aria-label={label}
  >
    <Icon name={icon} />
  </button>
);

ButtonIconGameControl.propTypes = {
  icon: PropTypes.oneOf(GAME_CONTROL_ICONS).isRequired,
  label: PropTypes.string.isRequired,
};

export default ButtonIconGameControl;
export { GAME_CONTROL_ICONS };
