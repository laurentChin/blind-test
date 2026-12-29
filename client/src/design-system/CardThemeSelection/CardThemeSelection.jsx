import PropTypes from "prop-types";

import Icon from "@design-system/Icon/Icon";
import ImageTheme, { THEME_IDS } from "@design-system/ImageTheme/ImageTheme";

import "@design-system/effects/motion.css";
import "@design-system/CardThemeSelection/CardThemeSelection.css";

// One entry per `Layout` variant of the Figma component set, with the step of
// the size scale its theme is drawn at.
const IMAGE_SIZES = { vertical: "130", horizontal: "64" };

const LAYOUTS = Object.keys(IMAGE_SIZES);

/**
 * The card that carries a music theme (Figma: `Card/Theme selection`): its
 * image and title, stacked in the grid of themes (`vertical`) or in a row that
 * recalls the chosen one (`horizontal`).
 *
 * It is a native `<button>`: the whole card is clickable. In the grid it is a
 * toggle carrying `aria-pressed`. The horizontal card with an `action` ("Modifier")
 * opens something rather than toggling, so it is only announced as pressed when
 * a caller passes `selected`. Hover, pressed and focus stay browser states
 * handled in CSS.
 *
 * `action` is shown at the end of the horizontal card only, as a pencil: its
 * word is left to screen readers. It is part of the button's name, not a control
 * of its own.
 *
 * The card takes the width it is given; the horizontal one between 240 and 340px.
 */
const CardThemeSelection = ({
  theme,
  title,
  layout = "vertical",
  action,
  selected,
  ...buttonProps
}) => {
  const shownAction = layout === "horizontal" ? action : undefined;

  return (
    <button
      {...buttonProps}
      type="button"
      className="card-theme-selection"
      data-layout={layout}
      aria-pressed={selected ?? (shownAction ? undefined : false)}
    >
      <ImageTheme theme={theme} size={IMAGE_SIZES[layout]} />
      <span className="card-theme-selection-title">{title}</span>
      {shownAction && (
        <>
          <Icon name="edit" />
          <span className="card-theme-selection-action">{shownAction}</span>
        </>
      )}
    </button>
  );
};

CardThemeSelection.propTypes = {
  theme: PropTypes.oneOf(THEME_IDS).isRequired,
  title: PropTypes.string.isRequired,
  layout: PropTypes.oneOf(LAYOUTS),
  action: PropTypes.string,
  selected: PropTypes.bool,
};

export default CardThemeSelection;
export { LAYOUTS };
