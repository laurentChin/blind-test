import PropTypes from "prop-types";

import AvatarImage, {
  AVATAR_IDS,
} from "@design-system/AvatarImage/AvatarImage";

import "@design-system/effects/hoverRing.css";
import "@design-system/effects/motion.css";
import "@design-system/AvatarSelectable/AvatarSelectable.css";

/**
 * The avatar of the selection grid (Figma: `Avatar/Selectable`): a round
 * picture to pick among others.
 *
 * It is a native radio: the avatars of a grid share a `name`, which gives the
 * browser's own behaviour — one tab stop for the group, arrow keys moving the
 * selection with the focus. The grid wraps them in a `role="group"` with its
 * label. Selection is the input's own: pass `checked` and `onChange`, or
 * `defaultChecked`. The picture is decorative, which leaves `label` as the
 * radio's whole accessible name: it is required.
 *
 * Hover, pressed and focus are browser states handled in CSS; hover turns the
 * ring once, on a pointer device that hovers, unless reduced motion is asked
 * for.
 *
 * Its width is fluid, between the 64px and 90px steps of the size scale, and
 * the parent (the grid) gives it the width it fills.
 */
const AvatarSelectable = ({ image, label, ...inputProps }) => (
  <label className="avatar-selectable hover-ring">
    <input {...inputProps} type="radio" aria-label={label} />
    <span className="avatar-selectable-face">
      <AvatarImage image={image} />
    </span>
    <span className="avatar-selectable-ring" aria-hidden="true" />
  </label>
);

AvatarSelectable.propTypes = {
  image: PropTypes.oneOf(AVATAR_IDS).isRequired,
  label: PropTypes.string.isRequired,
};

export default AvatarSelectable;
