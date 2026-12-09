import PropTypes from "prop-types";

import "@design-system/FormSwitch/FormSwitch.css";

/**
 * An on/off switch for a yes/no option, in the settings (Figma: `Form/Switch`).
 *
 * It is a native `<input type="checkbox" role="switch">` inside the `<label>`
 * that names it, so the whole row, label and switch, is clickable and the
 * browser handles the keyboard (Space) and the checked state. It is controlled
 * or not like any checkbox: `checked` + `onChange`, or `defaultChecked`.
 *
 * Selected or not is the `checked` state of the input, never a prop of its own,
 * and hover and focus are browser states handled in the stylesheet.
 */
const FormSwitch = ({ label, ...inputProps }) => (
  <label className="form-switch">
    <span className="form-switch-label">{label}</span>
    <input {...inputProps} type="checkbox" role="switch" />
  </label>
);

FormSwitch.propTypes = {
  label: PropTypes.node.isRequired,
};

export default FormSwitch;
