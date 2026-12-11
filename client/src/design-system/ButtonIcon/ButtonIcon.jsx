import PropTypes from "prop-types";

import Icon, { ICON_NAMES } from "@design-system/Icon/Icon";

import "@design-system/effects/motion.css";
import "@design-system/ButtonIcon/ButtonIcon.css";

// The `Style` variants of the Figma component: the color of the icon, and so
// of the veil drawn behind it, for a dark or a light background.
const BUTTON_ICON_TONES = ["onDark", "onLight"];

/**
 * An icon used as a button on its own (Figma: `Button/Icon`): the icon on a
 * round 40px disc that is veiled on hover and when pressed, and ringed when
 * focused.
 *
 * It is a native `<button>`, so the keyboard gets activation and focus for
 * free. Hover, pressed and focus are browser states handled in CSS, so none of
 * them is a prop. The icon is decorative, which leaves `label` as the whole
 * accessible name of the button: it is required.
 *
 * It does not replace the buttons that already carry an icon — `Button`,
 * `ButtonIconAdd`, `ButtonIconGameControl` — which have states of their own.
 *
 * With `swapIcons` (a list of icon names), `icon` is the one shown and a change
 * of it is animated from one to the other.
 *
 * The icon takes the color of the style: `onDark` (the default) for a dark
 * background, `onLight` for a light one.
 */
const ButtonIcon = ({
  icon,
  label,
  tone = "onDark",
  swapIcons,
  ...buttonProps
}) => (
  <button
    {...buttonProps}
    type="button"
    className="button-icon"
    data-tone={tone}
    aria-label={label}
  >
    {swapIcons ? (
      // Every icon stays drawn, only the current one shown: changing `icon`
      // turns one into the other instead of replacing it.
      <span className="button-icon-swap">
        {swapIcons.map((name) => (
          <span key={name} data-active={name === icon || undefined}>
            <Icon name={name} />
          </span>
        ))}
      </span>
    ) : (
      <Icon name={icon} />
    )}
  </button>
);

ButtonIcon.propTypes = {
  icon: PropTypes.oneOf(ICON_NAMES).isRequired,
  label: PropTypes.string.isRequired,
  tone: PropTypes.oneOf(BUTTON_ICON_TONES),
  swapIcons: PropTypes.arrayOf(PropTypes.oneOf(ICON_NAMES)),
};

export default ButtonIcon;
export { BUTTON_ICON_TONES };
