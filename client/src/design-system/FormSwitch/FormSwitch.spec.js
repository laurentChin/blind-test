import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import FormSwitch from "@design-system/FormSwitch/FormSwitch";

describe("FormSwitch", () => {
  it("is a switch, named after its label", () => {
    render(<FormSwitch label="Musique" />);

    const control = screen.getByRole("switch", { name: "Musique" });

    expect(control.tagName).toBe("INPUT");
    expect(control).toHaveAttribute("type", "checkbox");
  });

  it("is off unless it is told otherwise", () => {
    render(<FormSwitch label="Musique" />);

    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("is on with defaultChecked", () => {
    render(<FormSwitch label="Musique" defaultChecked />);

    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("toggles when the label is clicked, the whole row being the label", () => {
    render(<FormSwitch label="Musique" />);

    fireEvent.click(screen.getByText("Musique"));

    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("calls the handler with the new state", () => {
    const onChange = jest.fn();
    render(<FormSwitch label="Musique" onChange={onChange} />);

    fireEvent.click(screen.getByRole("switch"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.checked).toBe(true);
  });

  it("follows `checked` when it is controlled", () => {
    const { rerender } = render(
      <FormSwitch label="Musique" checked={false} onChange={() => {}} />,
    );
    expect(screen.getByRole("switch")).not.toBeChecked();

    rerender(<FormSwitch label="Musique" checked onChange={() => {}} />);

    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("lets the other native attributes through to the input", () => {
    render(<FormSwitch label="Musique" id="music" name="music" disabled />);

    expect(screen.getByRole("switch")).toHaveAttribute("id", "music");
    expect(screen.getByRole("switch")).toHaveAttribute("name", "music");
    expect(screen.getByRole("switch")).toBeDisabled();
  });
});

// Hover and focus are states of the input, handled in the stylesheet: no
// rendering test can see them, so these read the stylesheet itself.
describe("FormSwitch stylesheet", () => {
  const css = fs.readFileSync(path.join(__dirname, "FormSwitch.css"), "utf8");

  it("draws the 56 by 30 track of Figma, with a 20px thumb", () => {
    expect(css).toMatch(/inline-size:\s*var\(--size-56\)/);
    expect(css).toMatch(/block-size:\s*var\(--size-30\)/);
    expect(css).toMatch(/inline-size:\s*var\(--size-20\)/);
  });

  it("paints the track brand primary and the thumb white when on", () => {
    expect(css).toMatch(
      /input:checked\s*\{[^}]*background-color:\s*var\(--color-brand-primary\)/,
    );
    expect(css).toMatch(
      /input:checked::before\s*\{[^}]*background-color:\s*var\(--color-background-surface\)/,
    );
  });

  it("outlines the transparent track in the default border color when off", () => {
    expect(css).toMatch(/border:\s*var\(--form-switch-border-width\) solid/);
    expect(css).toMatch(/background-color:\s*transparent/);
  });

  it("slides the thumb only where motion is welcome", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)\s*\{[^}]*transition-duration/,
    );
  });

  it("lights a halo behind the thumb on hover, where there is a pointer", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)\s*\{\s*\.form-switch input:hover::before\s*\{[^}]*box-shadow:[^;]*var\(--size-30\) - var\(--size-20\)[^;]*var\(--color-text-on-dark\) 25%/,
    );
  });

  it("shrinks the face when pressed, with no halo", () => {
    expect(css).toMatch(
      /input:active\s*\{[^}]*inline-size:\s*calc\(var\(--size-56\) - 2 \* var\(--padding-2xs\)\)[^}]*block-size:\s*calc\(var\(--size-30\) - var\(--form-switch-border-width\)\)[^}]*margin:/,
    );
    expect(css).toMatch(/input:active::before\s*\{[^}]*box-shadow:\s*none/);
    expect(css.indexOf("input:active")).toBeGreaterThan(
      css.indexOf("input:hover::before"),
    );
  });

  it("keeps the values of the switch alone out of the tokens", () => {
    expect(css).toMatch(/--form-switch-border-width:\s*2px/);
    expect(css).not.toMatch(
      /--border-width-switch|--size-24|--size-52|--size-32|--form-switch-thumb-size/,
    );
  });

  it("rings the keyboard focus at the focus width", () => {
    expect(css).toMatch(
      /input:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-focus\) solid/,
    );
  });
});
