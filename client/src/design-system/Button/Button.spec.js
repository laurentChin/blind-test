import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import Button, {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
} from "@design-system/Button/Button";
import Icon from "@design-system/Icon/Icon";

describe("Button", () => {
  it("is a button, named after its label", () => {
    render(<Button>Next</Button>);

    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("offers three styles and two sizes", () => {
    expect(BUTTON_VARIANTS).toEqual(["primary", "secondary", "destructive"]);
    expect(BUTTON_SIZES).toEqual(["large", "medium"]);
  });

  it("is a large primary button by default", () => {
    render(<Button>Next</Button>);

    const button = screen.getByRole("button");

    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-size", "large");
  });

  it.each(BUTTON_VARIANTS)("carries the %s style", (variant) => {
    render(<Button variant={variant}>Next</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant);
  });

  it.each(BUTTON_SIZES)("carries the %s size", (size) => {
    render(<Button size={size}>Next</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("data-size", size);
  });

  it("draws no icon unless it is given one", () => {
    render(<Button>Next</Button>);

    expect(screen.getByRole("button").querySelector("svg")).toBeNull();
  });

  it("draws the icons on each side of the label, out of the accessibility tree", () => {
    render(
      <Button
        iconLeft={<Icon name="add" />}
        iconRight={<Icon name="chevron-right" />}
      >
        Next
      </Button>,
    );

    const [left, label, right] = screen.getByRole("button").children;

    expect(left).toHaveAttribute("data-name", "add");
    expect(left).toHaveAttribute("aria-hidden", "true");
    expect(label).toHaveTextContent("Next");
    expect(right).toHaveAttribute("data-name", "chevron-right");
    expect(right).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("calls the handler when it is clicked", () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Next</Button>);

    fireEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("can submit a form", () => {
    render(<Button type="submit">Create the game</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("lets the other native attributes through to the button", () => {
    render(<Button id="next">Next</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("id", "next");
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: no rendering test can see them through the stub, so these read
// the stylesheet itself, for the rules a later edit could silently break.
describe("Button stylesheet", () => {
  const css = fs.readFileSync(path.join(__dirname, "Button.css"), "utf8");

  it("takes its height from the size scale", () => {
    expect(css).toMatch(/block-size:\s*var\(--size-64\)/);
    expect(css).toMatch(
      /\[data-size="medium"\]\s*\{[^}]*block-size:\s*var\(--size-48\)[^}]*var\(--font-button-md\)/,
    );
  });

  it("fills its parent between 160px and 340px", () => {
    expect(css).toMatch(/inline-size:\s*100%/);
    expect(css).toMatch(/--button-min-width:\s*160px/);
    expect(css).toMatch(/--button-max-width:\s*340px/);
    expect(css).toMatch(/min-inline-size:\s*var\(--button-min-width\)/);
    expect(css).toMatch(/max-inline-size:\s*var\(--button-max-width\)/);
  });

  it("casts the shadow of the button", () => {
    expect(css).toMatch(/box-shadow:\s*var\(--shadow-button\)/);
  });

  it("paints the destructive style red on a light face", () => {
    expect(css).toMatch(
      /\[data-variant="destructive"\]\s*\{[^}]*--button-face:\s*var\(--color-action-secondary\)[^}]*--button-color:\s*var\(--color-action-destructive\)[^}]*--button-focus-color:\s*var\(--color-action-destructive\)/,
    );
  });

  it("draws the hover ring outside the face, so hovering never resizes it", () => {
    expect(css).toMatch(
      /\.button::before\s*\{[^}]*inset:\s*calc\(var\(--button-ring-width\) \* -1\)[^}]*visibility:\s*hidden/,
    );
    expect(css).toMatch(/--button-ring-width:\s*var\(--padding-2xs\)/);
    expect(css).toMatch(/\.button::after\s*\{[^}]*inset:\s*0/);
  });

  it("turns the ring red, still, for the destructive style", () => {
    expect(css).toMatch(
      /\[data-variant="destructive"\]::before\s*\{[^}]*--hover-ring-gradient:\s*linear-gradient\(\s*var\(--color-action-destructive\),\s*var\(--color-action-destructive\)/,
    );
  });

  it("hovers only where there is a pointer to hover with", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)\s*\{\s*\.button:hover::before\s*\{\s*visibility:\s*visible/,
    );
  });

  it("spins the ring on hover, unless motion is to be reduced", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.button:hover::before\s*\{\s*animation:\s*hover-ring-spin/,
    );
  });

  it("plays the ring once for each hover", () => {
    expect(css).toMatch(
      /animation:\s*hover-ring-spin var\(--hover-ring-duration\) linear;/,
    );
    expect(css).not.toMatch(/infinite/);
    expect(css).not.toMatch(/animation:\s*none/);
  });

  it("rings the keyboard focus inside the face, at the focus width", () => {
    expect(css).toMatch(
      /\.button:focus-visible::after\s*\{[^}]*box-shadow:\s*inset 0 0 0 var\(--border-width-focus\) var\(--button-focus-color\)/,
    );
    expect(css).toMatch(
      /\.button:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-focus\) solid transparent/,
    );
  });

  it("shrinks the face and drops the ring and the shadow when pressed", () => {
    expect(css).toMatch(/\.button:active\s*\{\s*box-shadow:\s*none/);
    expect(css).toMatch(
      /\.button:active::after\s*\{\s*inset:\s*var\(--button-pressed-inset\)/,
    );
    expect(css).toMatch(/\.button:active::before\s*\{\s*visibility:\s*hidden/);
  });

  it("lets pressed win over hover and focus", () => {
    const pressed = css.indexOf(".button:active::before");

    expect(pressed).toBeGreaterThan(css.indexOf(".button:hover::before"));
    expect(pressed).toBeGreaterThan(css.indexOf(".button:focus-visible"));
  });
});
