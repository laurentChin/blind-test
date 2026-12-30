import PropTypes from "prop-types";

import ordinal from "@helpers/ordinal";

import crown from "@design-system/ButtonRank/assets/crown.svg";

import "@design-system/ButtonRank/ButtonRank.css";

/**
 * A player's rank, and the way into the ranking (Figma: `Button/Rank`): a pill
 * showing "1er", "2e"…, with "ex æquo" when the rank is shared and a crown
 * before the first place.
 *
 * It is a native `<button>` opening a dialog, named after the rank and what it
 * does. The screen owns that dialog, so it is the one to pass `aria-expanded`,
 * with `onClick` or any other native attribute.
 *
 * Hover, pressed and focus are browser states, handled in the stylesheet, so
 * none is a prop.
 *
 * The background blends into what is behind the pill: an ancestor with a
 * transform, an opacity or a `z-index` of its own would cut it off from it.
 */
const ButtonRank = ({ rank, tied = false, ...buttonProps }) => {
  const label = tied ? `${ordinal(rank)} ex æquo` : ordinal(rank);

  return (
    <button
      {...buttonProps}
      type="button"
      className="button-rank"
      aria-haspopup="dialog"
      aria-label={`Classement : ${label}, voir le classement`}
    >
      <span className="button-rank-background" aria-hidden="true" />
      <span className="button-rank-veil" aria-hidden="true" />
      {rank === 1 && <img className="button-rank-crown" src={crown} alt="" />}
      <span className="button-rank-label">{label}</span>
    </button>
  );
};

ButtonRank.propTypes = {
  rank: PropTypes.number.isRequired,
  tied: PropTypes.bool,
};

export default ButtonRank;
