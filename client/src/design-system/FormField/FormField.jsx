import { useId } from "react";
import PropTypes from "prop-types";

import FormTextField from "@design-system/FormTextField/FormTextField";
import Icon, { ICON_NAMES } from "@design-system/Icon/Icon";

import "@design-system/FormField/FormField.css";

// The background the label and the unit are written for: they are white on the
// dark game background, and dark on a white card.
const FORM_FIELD_TONES = ["onDark", "onLight"];

/**
 * A complete field (Figma: `Form/Form field`): a label above a text field, an
 * optional unit beside it (« secondes »), and an error message under it.
 *
 * It is a native `<label for>` and `<input>`; every other attribute goes to the
 * input (`value` + `onChange` or `defaultValue`, `placeholder`, `type`,
 * `name`, `required`…). Focus is a browser state handled in the stylesheet, and
 * the filled or empty look follows the value, so neither is a prop.
 *
 * `error` is the one state: when it is set, the field turns red, the input gets
 * `aria-invalid` and is described by the message, which is announced when it
 * appears. Leave it out for a valid field.
 *
 * `tone` is `onDark` (the default) for the game background, `onLight` when the
 * field sits on a white card.
 *
 * It fills its parent up to 340px, error message included, and shrinks with it.
 * A screen with a real need for another limit sets `--form-field-max-width`. A
 * short numeric value takes a narrow field: give
 * the field a width with `className`, it hugs down to 80px.
 */
const FormField = ({
  label,
  error,
  unit,
  icon,
  tone = "onDark",
  className,
  id,
  ...inputProps
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div
      className={["form-field", className].filter(Boolean).join(" ")}
      data-tone={tone}
    >
      <label htmlFor={inputId} className="form-field-label">
        {label}
      </label>
      <div className="form-field-row">
        <FormTextField
          {...inputProps}
          id={inputId}
          icon={icon}
          invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {unit && <span className="form-field-unit">{unit}</span>}
      </div>
      {error && (
        <p id={errorId} className="form-field-error" role="alert">
          <Icon name="warning" size="20" />
          {error}
        </p>
      )}
    </div>
  );
};

FormField.propTypes = {
  label: PropTypes.node.isRequired,
  error: PropTypes.string,
  unit: PropTypes.string,
  icon: PropTypes.oneOf(ICON_NAMES),
  tone: PropTypes.oneOf(FORM_FIELD_TONES),
  className: PropTypes.string,
  id: PropTypes.string,
};

export default FormField;
export { FORM_FIELD_TONES };
