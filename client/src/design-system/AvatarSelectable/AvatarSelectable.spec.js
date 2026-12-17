import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";

const renderAvatar = (props) =>
  render(
    <AvatarSelectable
      name="avatar"
      image="fleur-bleue"
      label="Fleur bleue"
      {...props}
    />,
  );

describe("AvatarSelectable", () => {
  it("is a radio, named after its label", () => {
    renderAvatar();

    expect(screen.getByRole("radio", { name: "Fleur bleue" })).toHaveAttribute(
      "type",
      "radio",
    );
  });

  it("keeps its picture out of the accessibility tree", () => {
    renderAvatar();

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the avatar it is given", () => {
    const { container } = renderAvatar({ image: "lotus-rose" });

    expect(container.querySelector("img").getAttribute("src")).toContain(
      "lotus-rose",
    );
  });

  it("is not selected by default", () => {
    renderAvatar();

    expect(screen.getByRole("radio")).not.toBeChecked();
  });

  it("is selected when checked", () => {
    renderAvatar({ defaultChecked: true });

    expect(screen.getByRole("radio")).toBeChecked();
  });

  it("calls the handler when it is picked", () => {
    const onChange = jest.fn();
    renderAvatar({ onChange });

    fireEvent.click(screen.getByRole("radio"));

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("picks one avatar at a time among those sharing a name", () => {
    render(
      <div role="radiogroup" aria-label="Avatar">
        <AvatarSelectable name="a" image="lotus-rose" label="Un" />
        <AvatarSelectable name="a" image="fleur-bleue" label="Deux" />
      </div>,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Un" }));
    fireEvent.click(screen.getByRole("radio", { name: "Deux" }));

    expect(screen.getByRole("radio", { name: "Un" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Deux" })).toBeChecked();
  });

  it("lets the other native attributes through to the radio", () => {
    renderAvatar({ id: "avatar", disabled: true });

    expect(screen.getByRole("radio")).toHaveAttribute("id", "avatar");
    expect(screen.getByRole("radio")).toBeDisabled();
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: no rendering test can see them through the stub, so these read
// the stylesheet itself, for the rules a later edit could silently break.
const css = fs.readFileSync(
  path.join(__dirname, "AvatarSelectable.css"),
  "utf8",
);

describe("AvatarSelectable stylesheet", () => {
  it("keeps its width between the 64 and 90 steps of the size scale", () => {
    expect(css).toMatch(/min-inline-size:\s*var\(--size-64\)/);
    expect(css).toMatch(/max-inline-size:\s*var\(--size-90\)/);
  });

  it("shows the hover ring only where a pointer can hover", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)[\s\S]*:hover \.avatar-selectable-ring/,
    );
  });

  it("fades the ring in over 150ms", () => {
    expect(css).toMatch(/--avatar-selectable-ring-fade:\s*150ms/);
    expect(css).toMatch(
      /transition:\s*opacity var\(--avatar-selectable-ring-fade\)/,
    );
  });

  it("turns the ring once, backwards, and not with reduced motion", () => {
    expect(css).toMatch(
      /prefers-reduced-motion: no-preference[\s\S]*animation: avatar-selectable-spin var\(--hover-ring-duration\) linear;/,
    );
    expect(css).toMatch(
      /@keyframes avatar-selectable-spin\s*{\s*to\s*{\s*--hover-ring-angle:\s*-360deg/,
    );
  });

  it("draws selected and focus with the same still ring, 2px from the face", () => {
    expect(css).toMatch(
      /input:checked ~ \.avatar-selectable-ring,\s*\.avatar-selectable input:focus-visible ~ \.avatar-selectable-ring\s*{[^}]*brand-secondary/,
    );
    expect(css).toMatch(/--avatar-selectable-ring-gap:\s*2px/);
    expect(css).toMatch(/box-shadow:[^;]*var\(--color-background-surface\)/);
  });

  it("shrinks the face evenly when pressed, and brings it back without a spring", () => {
    expect(css).toMatch(
      /:active \.avatar-selectable-face\s*{\s*scale:\s*var\(--motion-press-scale\);/,
    );
    expect(css).toMatch(
      /\n {2}\.avatar-selectable-face\s*{\s*transition:\s*scale var\(--motion-press-duration\) var\(--motion-press-easing\);/,
    );
  });
});
