import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import ButtonIcon, {
  BUTTON_ICON_TONES,
} from "@design-systems/ButtonIcon/ButtonIcon";
import { ICON_NAMES } from "@design-systems/Icon/Icon";

const renderButton = (props) =>
  render(<ButtonIcon icon="close" label="Fermer" {...props} />);

describe("ButtonIcon", () => {
  it("is a button, named after its label", () => {
    renderButton();

    expect(screen.getByRole("button", { name: "Fermer" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it.each(ICON_NAMES)(
    "draws the %s icon, out of the accessibility tree",
    (icon) => {
      renderButton({ icon });

      const shape = screen
        .getByRole("button")
        .querySelector(`[data-name="${icon}"]`);

      expect(shape).toBeInTheDocument();
      expect(shape).toHaveAttribute("aria-hidden", "true");
    },
  );

  it("calls the handler when it is clicked", () => {
    const onClick = jest.fn();
    renderButton({ onClick });

    fireEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lets the other native attributes through to the button", () => {
    renderButton({ id: "close-panel", "aria-controls": "panel" });

    expect(screen.getByRole("button")).toHaveAttribute("id", "close-panel");
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-controls",
      "panel",
    );
  });

  it("offers the two styles of the Figma component", () => {
    expect(BUTTON_ICON_TONES).toEqual(["on-dark", "on-light"]);
  });

  it("is made for a dark background unless told otherwise", () => {
    renderButton();

    expect(screen.getByRole("button")).toHaveAttribute("data-tone", "on-dark");
  });

  it("takes the light style when asked for it", () => {
    renderButton({ tone: "on-light" });

    expect(screen.getByRole("button")).toHaveAttribute("data-tone", "on-light");
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: no rendering test can see them through the stub, so these read
// the stylesheet itself, for the rules a later edit could silently break.
describe("ButtonIcon stylesheet", () => {
  const css = fs.readFileSync(path.join(__dirname, "ButtonIcon.css"), "utf8");
  const declared = (property) =>
    Number(css.match(new RegExp(`${property}:\\s*(\\d+)`))[1]);

  it("keeps a hit area of at least 44 × 44", () => {
    expect(declared("--button-icon-hit-size")).toBeGreaterThanOrEqual(44);
  });

  it("veils the disc at 15% on hover and 30% pressed on dark, 8% and 16% on light", () => {
    expect(declared("--button-icon-hover-veil")).toBe(15);
    expect(declared("--button-icon-pressed-veil")).toBe(30);
    expect(css).toMatch(
      /\[data-tone="on-light"\]\s*\{[^}]*--button-icon-hover-veil:\s*8%[^}]*--button-icon-pressed-veil:\s*16%/,
    );
  });

  it("hovers only where there is a pointer to hover with", () => {
    expect(css).toMatch(/@media \(hover: hover\)\s*\{\s*\.button-icon:hover/);
  });

  it("lets pressed win over hover", () => {
    expect(css.indexOf(".button-icon:active")).toBeGreaterThan(
      css.indexOf(".button-icon:hover"),
    );
  });

  it("draws the focus ring inside the disc, in the brand cyan", () => {
    expect(css).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-focus\) solid var\(--color-brand-secondary\)[^}]*outline-offset:\s*calc\(var\(--border-width-focus\) \* -1\)/,
    );
  });
});
