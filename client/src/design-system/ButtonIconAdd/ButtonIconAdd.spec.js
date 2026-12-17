import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import ButtonIconAdd from "@design-system/ButtonIconAdd/ButtonIconAdd";

const renderButton = (props) =>
  render(<ButtonIconAdd label="Générer un nouvel avatar" {...props} />);

describe("ButtonIconAdd", () => {
  it("is a button, named after its label", () => {
    renderButton();

    expect(
      screen.getByRole("button", { name: "Générer un nouvel avatar" }),
    ).toHaveAttribute("type", "button");
  });

  it("draws the add icon, out of the accessibility tree", () => {
    renderButton();

    const shape = screen.getByRole("button").querySelector('[data-name="add"]');

    expect(shape).toBeInTheDocument();
    expect(shape).toHaveAttribute("aria-hidden", "true");
  });

  it("is never selected: it is no toggle", () => {
    renderButton();

    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("calls the handler when it is clicked", () => {
    const onClick = jest.fn();
    renderButton({ onClick });

    fireEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lets the other native attributes through to the button", () => {
    renderButton({ id: "add-avatar", disabled: true });

    expect(screen.getByRole("button")).toHaveAttribute("id", "add-avatar");
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: no rendering test can see them through the stub, so these read
// the stylesheet itself, for the rules a later edit could silently break.
const css = fs.readFileSync(path.join(__dirname, "ButtonIconAdd.css"), "utf8");

describe("ButtonIconAdd stylesheet", () => {
  // Chrome before 133 and Safari before March 2025 give a <button> a default
  // `align-items: flex-start`, which squashes the face at the top.
  it("stretches its face itself, whatever the browser's default", () => {
    expect(css).toMatch(/\.button-icon-add\s*\{[^}]*align-items:\s*stretch/);
  });

  it("keeps its width between the 64 and 90 steps of the size scale", () => {
    expect(css).toMatch(/min-inline-size:\s*var\(--size-64\)/);
    expect(css).toMatch(/max-inline-size:\s*var\(--size-90\)/);
  });

  it("shows the hover ring only where a pointer can hover", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)[\s\S]*:hover \.button-icon-add-ring/,
    );
  });

  it("fades the ring in over 150ms", () => {
    expect(css).toMatch(/--button-icon-add-ring-fade:\s*150ms/);
    expect(css).toMatch(
      /transition:\s*opacity var\(--button-icon-add-ring-fade\)/,
    );
  });

  it("turns the ring once, backwards, and not with reduced motion", () => {
    expect(css).toMatch(
      /prefers-reduced-motion: no-preference[\s\S]*animation: button-icon-add-spin var\(--hover-ring-duration\) linear;/,
    );
    expect(css).toMatch(
      /@keyframes button-icon-add-spin\s*{\s*to\s*{\s*--hover-ring-angle:\s*-360deg/,
    );
  });

  it("draws the focus as a still cyan ring, 2px from the face", () => {
    expect(css).toMatch(
      /:focus-visible \.button-icon-add-ring\s*{[^}]*brand-secondary/,
    );
    expect(css).toMatch(/--button-icon-add-ring-gap:\s*2px/);
    expect(css).toMatch(/box-shadow:[^;]*var\(--color-background-surface\)/);
  });

  it("shrinks the face evenly when pressed, and brings it back without a spring", () => {
    expect(css).toMatch(
      /:active \.button-icon-add-face\s*{\s*scale:\s*var\(--motion-press-scale\);/,
    );
    expect(css).toMatch(
      /\n {2}\.button-icon-add-face\s*{\s*transition:\s*scale var\(--motion-press-duration\) var\(--motion-press-easing\);/,
    );
  });
});
