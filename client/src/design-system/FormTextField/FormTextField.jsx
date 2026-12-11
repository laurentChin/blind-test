import { useRef, useState } from "react";
import PropTypes from "prop-types";

import Icon, { ICON_NAMES } from "@design-system/Icon/Icon";

import "@design-system/FormTextField/FormTextField.css";

/**
 * The box of a text field on its own (Figma: `Form/Text field`): an optional
 * icon on the left, the text, and a cross on the right that clears it. It is
 * the piece `FormField` builds on, which adds the label, the unit and the error
 * message; it is not meant to sit alone in a screen.
 *
 * It is a native `<input>`, so every attribute of one goes through — `value`
 * with `onChange`, or `defaultValue`, `placeholder`, `type`, `inputMode`… —
 * and the browser keeps the typing, the caret and the autofill. It is
 * controlled or not like any input.
 *
 * Focus is a browser state handled in the stylesheet, and so is the text cursor
 * on hover, so neither is a prop. `invalid` is the one state that comes from
 * the caller: it sets `aria-invalid` and the red outline.
 *
 * The cross is there only while the field is filled (unless `clearable` is
 * false, for a short value that is not worth erasing), in every state, and it is a
 * real button named « Effacer »: it empties the input through the native
 * `input` event, so `onChange` runs as if the user had erased the text.
 */
const FormTextField = ({
  icon,
  invalid = false,
  clearable = true,
  value,
  defaultValue,
  onChange,
  ...inputProps
}) => {
  const inputRef = useRef(null);
  const [typed, setTyped] = useState(String(defaultValue ?? "") !== "");

  const filled = value === undefined ? typed : String(value) !== "";
  const editable = !inputProps.disabled && !inputProps.readOnly;

  const handleChange = (event) => {
    setTyped(event.target.value !== "");
    onChange?.(event);
  };

  const clear = () => {
    const input = inputRef.current;
    // Writing `input.value` directly would go unseen by React, which tracks the
    // value itself: the native setter followed by an `input` event does what
    // the keyboard does.
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    ).set.call(input, "");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  };

  return (
    <div className="form-text-field" data-invalid={invalid || undefined}>
      {icon && <Icon name={icon} />}
      <input
        {...inputProps}
        ref={inputRef}
        type={inputProps.type ?? "text"}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        aria-invalid={invalid || undefined}
      />
      {clearable && filled && editable && (
        <button type="button" aria-label="Effacer" onClick={clear}>
          <Icon name="close" />
        </button>
      )}
    </div>
  );
};

FormTextField.propTypes = {
  icon: PropTypes.oneOf(ICON_NAMES),
  invalid: PropTypes.bool,
  clearable: PropTypes.bool,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
};

export default FormTextField;
