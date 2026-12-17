import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import ButtonIconGameControl, {
  GAME_CONTROL_ICONS,
} from "@design-system/ButtonIconGameControl/ButtonIconGameControl";

const renderButton = (props) =>
  render(<ButtonIconGameControl icon="pause" label="Pause" {...props} />);

describe("ButtonIconGameControl", () => {
  it("is a button, named after its label", () => {
    renderButton();

    expect(screen.getByRole("button", { name: "Pause" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("offers the three controls of the music", () => {
    expect(GAME_CONTROL_ICONS).toEqual(["pause", "play", "skip"]);
  });

  it.each(["pause", "play", "skip"])(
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
    renderButton({ id: "pause-music", disabled: true });

    expect(screen.getByRole("button")).toHaveAttribute("id", "pause-music");
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: no rendering test can see them through the stub, so these read
// the stylesheet itself, for the rules a later edit could silently break.
describe("ButtonIconGameControl stylesheet", () => {
  const css = fs.readFileSync(
    path.join(__dirname, "ButtonIconGameControl.css"),
    "utf8",
  );

  it("is a disc of the game control size", () => {
    expect(css).toMatch(/inline-size:\s*var\(--size-56\)/);
    expect(css).toMatch(/block-size:\s*var\(--size-56\)/);
  });

  it("veils the brand gradient with white at 70%", () => {
    expect(css).toMatch(/--button-icon-game-control-veil:\s*70%/);
    expect(css).toMatch(/var\(--gradient-brand-1\)/);
  });

  it("hovers only where there is a pointer to hover with", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)\s*\{\s*\.button-icon-game-control:hover/,
    );
  });

  it("spins the ring on hover, unless motion is to be reduced", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.button-icon-game-control:hover::before\s*\{\s*animation:\s*hover-ring-spin/,
    );
  });

  it("leaves the animation of the button itself to the screens", () => {
    // An animation set on the button on hover replaces the one a screen gave
    // it, which then plays again, from the start, when the pointer leaves.
    const animated = [...css.matchAll(/([^{}]+)\{[^{}]*animation:/g)].map(
      ([, selector]) => selector.trim(),
    );

    expect(animated).toEqual([".button-icon-game-control:hover::before"]);
  });

  it("plays the ring once for each hover", () => {
    expect(css).toMatch(
      /animation:\s*hover-ring-spin var\(--hover-ring-duration\) linear;/,
    );
    expect(css).not.toMatch(/infinite/);
    // Taking the animation away on press or focus would play it again once
    // given back, with the pointer still there.
    expect(css).not.toMatch(/animation:\s*none/);
  });

  it("rings the focused button at the focus width", () => {
    expect(css).toMatch(
      /\.button-icon-game-control:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-focus\) solid transparent/,
    );
    expect(css).toMatch(
      /\.button-icon-game-control:focus-visible::before\s*\{[^}]*border-width:\s*var\(--border-width-focus\)/,
    );
  });

  it("drops the ring and the shadow when pressed, over hover and focus", () => {
    expect(css).toMatch(
      /\.button-icon-game-control:active::before\s*\{[^}]*background-clip:\s*border-box[^}]*box-shadow:\s*none/,
    );
    const pressed = css.indexOf(".button-icon-game-control:active::before");

    expect(pressed).toBeGreaterThan(
      css.indexOf(".button-icon-game-control:hover::before"),
    );
    expect(pressed).toBeGreaterThan(
      css.indexOf(".button-icon-game-control:focus-visible::before"),
    );
  });
});

// The ring of the hover state, shared with the other buttons of the system.
describe("hover ring stylesheet", () => {
  const css = fs.readFileSync(
    path.join(__dirname, "../effects/hoverRing.css"),
    "utf8",
  );

  it("takes the colors of the Figma ring, in order", () => {
    expect(css).toMatch(
      /conic-gradient\([^;]*--color-brand-secondary[^;]*--color-brand-primary[^;]*30%[^;]*--color-background-default[^;]*60%[^;]*--color-brand-secondary/,
    );
  });

  it("turns once, in a second", () => {
    expect(css).toMatch(/--hover-ring-duration:\s*1s/);
    expect(css).toMatch(
      /@keyframes hover-ring-spin\s*\{\s*to\s*\{\s*--hover-ring-angle:\s*360deg/,
    );
  });
});
