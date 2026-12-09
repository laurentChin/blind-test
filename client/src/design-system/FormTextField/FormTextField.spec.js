import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import FormTextField from "@design-system/FormTextField/FormTextField";

describe("FormTextField", () => {
  it("is a native text input", () => {
    render(<FormTextField aria-label="Durée" />);

    const input = screen.getByRole("textbox", { name: "Durée" });

    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("type", "text");
  });

  it("lets the other native attributes through to the input", () => {
    render(
      <FormTextField
        aria-label="Durée"
        name="duration"
        placeholder="30"
        inputMode="numeric"
      />,
    );

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("name", "duration");
    expect(input).toHaveAttribute("placeholder", "30");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });

  it("draws the icon on the left, decorative", () => {
    const { container } = render(
      <FormTextField aria-label="Recherche" icon="search" />,
    );

    expect(container.querySelector('[data-name="search"]')).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("has no clear button while it is empty", () => {
    render(<FormTextField aria-label="Durée" />);

    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("has the clear button when it starts filled", () => {
    render(<FormTextField aria-label="Durée" defaultValue="30" />);

    expect(screen.getByRole("button", { name: "Effacer" })).toBeInTheDocument();
  });

  it("shows the clear button as soon as something is typed, and hides it when it is erased", () => {
    render(<FormTextField aria-label="Durée" />);
    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "3" } });
    expect(screen.getByRole("button", { name: "Effacer" })).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "" } });
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("empties an uncontrolled field and gives it the focus back", () => {
    render(<FormTextField aria-label="Durée" defaultValue="30" />);

    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("calls onChange with the empty value when it is cleared", () => {
    const onChange = jest.fn();
    render(
      <FormTextField
        aria-label="Durée"
        defaultValue="30"
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe("");
  });

  it("follows `value` when it is controlled, the clear button asking the owner to empty it", () => {
    const Controlled = () => {
      const [value, setValue] = React.useState("30");
      return (
        <FormTextField
          aria-label="Durée"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    };
    render(<Controlled />);
    expect(screen.getByRole("textbox")).toHaveValue("30");

    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("keeps the clear button out of a disabled or read-only field", () => {
    const { rerender } = render(
      <FormTextField aria-label="Durée" defaultValue="30" disabled />,
    );
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();

    rerender(<FormTextField aria-label="Durée" defaultValue="30" readOnly />);
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("flags itself as invalid for the browser and the screen reader", () => {
    render(<FormTextField aria-label="Durée" invalid />);

    expect(screen.getByRole("textbox")).toBeInvalid();
  });

  it("is valid unless it is told otherwise", () => {
    render(<FormTextField aria-label="Durée" />);

    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });
});

// Focus is a state of the input, handled in the stylesheet: no rendering test
// can see it, so these read the stylesheet itself.
describe("FormTextField stylesheet", () => {
  // Comments are left out: they name the selectors they explain.
  const css = fs
    .readFileSync(path.join(__dirname, "FormTextField.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("is 56 tall with padding/sm, radius/sm and a 1px outline", () => {
    expect(css).toMatch(/block-size:\s*var\(--size-56\)/);
    expect(css).toMatch(/padding:\s*var\(--padding-sm\)/);
    expect(css).toMatch(/border-radius:\s*var\(--radius-sm\)/);
    expect(css).toMatch(
      /border:\s*var\(--border-width-default\) solid var\(--color-border-default\)/,
    );
  });

  it("hugs down to 80px", () => {
    expect(css).toMatch(/min-inline-size:\s*80px/);
  });

  it("turns the outline red when invalid", () => {
    expect(css).toMatch(
      /\[data-invalid\]\s*\{[^}]*border-color:\s*var\(--color-feedback-error\)/,
    );
  });

  it("rings the focus cyan at the focus width, flush with the box", () => {
    expect(css).toMatch(
      /:focus-within\s*\{[^}]*border-color:\s*var\(--color-brand-secondary\)[^}]*outline:\s*calc\(var\(--border-width-focus\) - var\(--border-width-default\)\) solid/,
    );
    expect(css).not.toMatch(/outline-offset/);
  });

  it("lets the focus win over the error", () => {
    expect(css.indexOf(":focus-within")).toBeGreaterThan(
      css.indexOf("[data-invalid]"),
    );
  });

  it("has no hover state and keeps the native text cursor", () => {
    expect(css).not.toMatch(/:hover/);
    expect(css).not.toMatch(/\.form-text-field(?: input)?\s*\{[^}]*cursor/);
  });

  it("writes the placeholder in the muted color", () => {
    expect(css).toMatch(
      /::placeholder\s*\{[^}]*color:\s*var\(--color-text-muted\)/,
    );
  });
});
