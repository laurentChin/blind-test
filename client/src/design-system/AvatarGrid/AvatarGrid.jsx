import PropTypes from "prop-types";

import ButtonIconAdd from "@design-system/ButtonIconAdd/ButtonIconAdd";

import "@design-system/AvatarGrid/AvatarGrid.css";

/**
 * The avatar selection grid (Figma: `Avatar/Grid`): the avatars to pick among,
 * then the "+" button as the last cell.
 *
 * It fills the width of its parent, and the number of columns follows that
 * width — the fewest that keep the cells between the 64px and 90px steps of the
 * size scale — so there is no size or column prop: the stylesheet does it with
 * container queries.
 *
 * `children` are the `AvatarSelectable` of the grid. They share a `name`, which
 * makes them one native radio group (one tab stop, arrow keys moving the
 * selection with the focus). The cells sit in a `role="group"` named by
 * `label`, not a `radiogroup`: the "+" is a button, which a radiogroup cannot
 * hold.
 *
 * The "+" is shown when `onAdd` is given, and left out otherwise (the grid is
 * full). Its `addLabel` is its accessible name.
 */
const AvatarGrid = ({ label, addLabel, onAdd, children }) => (
  <div className="avatar-grid">
    <div className="avatar-grid-cells" role="group" aria-label={label}>
      {children}
      {onAdd && <ButtonIconAdd label={addLabel} onClick={onAdd} />}
    </div>
  </div>
);

AvatarGrid.propTypes = {
  label: PropTypes.string.isRequired,
  addLabel: (props, propName, componentName) =>
    props.onAdd && typeof props[propName] !== "string"
      ? new Error(
          `${componentName}: \`${propName}\` is required with \`onAdd\`, it is the name of the "+" button.`,
        )
      : null,
  onAdd: PropTypes.func,
  children: PropTypes.node,
};

export default AvatarGrid;
