import PropTypes from "prop-types";

import "@design-system/CardGameSelection/CardGameSelection.css";

/**
 * The card that picks a side of the game (Figma: `Card/Game selection`): a
 * round image beside a title and a text.
 *
 * It is a native `<button>` carrying `aria-pressed`, so a screen reader
 * announces the choice and whether it is the chosen one, and the keyboard
 * gets activation and focus for free. Hover, pressed and focus stay browser
 * states handled in CSS; only `selected` comes in as a prop.
 *
 * Pass `selected={null}` where the card acts at once rather than holds a choice:
 * the button then carries no `aria-pressed`, and isn't announced as a toggle.
 *
 * `image` is the instance swap of the Figma node, usually an
 * `ImageParticipant`. Keep it decorative: the title and text name the button.
 *
 * The card takes the width it is given.
 */
const CardGameSelection = ({
  image,
  title,
  text,
  selected = false,
  ...buttonProps
}) => (
  <button
    {...buttonProps}
    type="button"
    className="card-game-selection"
    aria-pressed={selected}
  >
    <span className="card-game-selection-image">{image}</span>
    <span className="card-game-selection-content">
      <span className="card-game-selection-title">{title}</span>
      <span className="card-game-selection-text">{text}</span>
    </span>
  </button>
);

CardGameSelection.propTypes = {
  image: PropTypes.node.isRequired,
  title: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
  selected: PropTypes.bool,
};

export default CardGameSelection;
