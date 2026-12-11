import PropTypes from "prop-types";

import Icon from "@design-system/Icon/Icon";

import "@design-system/effects/motion.css";
import "@design-system/CardThemeSelectionSeeMore/CardThemeSelectionSeeMore.css";

/**
 * The card that closes the grid of themes and gives access to the others
 * (Figma: `Card/Theme selection see more`): a chevron above its title.
 *
 * It is a native `<button>`: the whole card is clickable. It opens something
 * rather than toggling, so it is only announced as pressed when a caller passes
 * `selected`. Hover, pressed and focus stay browser states handled in CSS.
 *
 * The card takes the width it is given.
 */
const CardThemeSelectionSeeMore = ({
  title = "Voir plus",
  selected,
  ...buttonProps
}) => (
  <button
    {...buttonProps}
    type="button"
    className="card-theme-selection-see-more"
    aria-pressed={selected}
  >
    <Icon name="chevron-right" />
    <span className="card-theme-selection-see-more-title">{title}</span>
  </button>
);

CardThemeSelectionSeeMore.propTypes = {
  title: PropTypes.string,
  selected: PropTypes.bool,
};

export default CardThemeSelectionSeeMore;
