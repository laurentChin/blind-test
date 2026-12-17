import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import Button from "@design-system/Button/Button";
import OverlayPopover, {
  OVERLAY_POPOVER_POSITIONS,
} from "@design-system/OverlayPopover/OverlayPopover";

const renderPopover = (props) => {
  const onDismiss = jest.fn();

  render(
    <>
      <button type="button">Sous la bulle</button>
      <OverlayPopover onDismiss={onDismiss} {...props}>
        Clique ici.
      </OverlayPopover>
    </>,
  );

  return { onDismiss, popover: screen.getByRole("dialog", { hidden: true }) };
};

describe("OverlayPopover", () => {
  it("is a native popover named by its text", () => {
    const { popover } = renderPopover();

    expect(popover).toHaveAttribute("popover", "manual");
    expect(popover).toHaveAccessibleName("Clique ici.");
  });

  it.each(OVERLAY_POPOVER_POSITIONS)("puts its arrow on the %s", (position) => {
    const { popover } = renderPopover({ position });

    expect(popover).toHaveAttribute("data-position", position);
  });

  it("only has a veil when asked", () => {
    expect(renderPopover().popover).not.toHaveAttribute("data-scrim");
  });

  it("shows a veil with `scrim`", () => {
    expect(renderPopover({ scrim: true }).popover).toHaveAttribute(
      "data-scrim",
    );
  });

  it("focuses its button", () => {
    renderPopover({ action: <Button>Compris</Button> });

    expect(screen.getByText("Compris").closest("button")).toHaveFocus();
  });

  it("is dismissed by Escape", () => {
    const { onDismiss } = renderPopover();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("is dismissed by a click outside, not by one inside", () => {
    const { onDismiss, popover } = renderPopover();

    fireEvent.click(popover);
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Sous la bulle"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("lets a click reach what it points at, and no other element", () => {
    const onClick = jest.fn();
    const onDismiss = jest.fn();

    render(
      <>
        <button type="button" className="target" onClick={onClick}>
          <span>Cible</span>
        </button>
        <button type="button" onClick={onClick}>
          Autre
        </button>
        <OverlayPopover target=".target" onDismiss={onDismiss}>
          Clique ici.
        </OverlayPopover>
      </>,
    );

    fireEvent.click(screen.getByText("Autre"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Cible"));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // jsdom runs no animation, so the stylesheet is read.
  describe("animation", () => {
    const css = fs.readFileSync(
      path.join(__dirname, "OverlayPopover.css"),
      "utf8",
    );
    const [still, moving] = css.split(
      "@media (prefers-reduced-motion: no-preference)",
    );

    it("grows evenly from 95% while it fades in, with a single slight bounce", () => {
      expect(css).toMatch(
        /@keyframes overlay-popover-appear {\s*from {\s*scale: 95%;\s*opacity: 0;\s*}\s*60% {\s*scale: 102%;\s*animation-timing-function: ease-in-out;\s*}\s*}/,
      );
      expect(moving).toMatch(
        /animation: overlay-popover-appear var\(--motion-appear-duration\)\s*var\(--motion-press-easing\);/,
      );
    });

    it("fades its veil in over the same time", () => {
      expect(moving).toMatch(
        /::backdrop {\s*animation: overlay-popover-scrim-appear var\(--motion-appear-duration\)\s*var\(--motion-press-easing\);/,
      );
    });

    it("does not move with reduced motion", () => {
      expect(still).not.toMatch(/animation|transition/);
    });
  });
});
