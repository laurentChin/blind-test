import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen } from "@testing-library/react";

import Vinyle, { VINYLE_TYPES } from "@design-system/Vinyle/Vinyle";

const renderVinyle = (props) => render(<Vinyle {...props} />);

const text = (container) => container.querySelector("text")?.textContent;
// The sector paths are always there; a sector is drawn once they have a shape.
const sector = (container) =>
  [...container.querySelectorAll("[data-sector]")].filter((path) =>
    path.getAttribute("d"),
  );
const cover = (container) => container.querySelector("image");

describe("Vinyle", () => {
  it("offers the five states of the Figma component", () => {
    expect(VINYLE_TYPES).toEqual([
      "guess",
      "timer",
      "timer-disabled",
      "reveal",
      "disabled",
    ]);
  });

  it("asks to guess with a question mark, and draws no sector", () => {
    const { container } = renderVinyle();

    expect(text(container)).toBe("?");
    expect(sector(container)).toHaveLength(0);
    expect(cover(container)).not.toBeInTheDocument();
  });

  it.each(["timer", "timer-disabled"])(
    "shows the time left and the sector in %s",
    (type) => {
      const { container } = renderVinyle({
        type,
        countdown: { seconds: 5, elapsed: 1.25 },
      });

      expect(text(container)).toBe("4");
      expect(sector(container)).toHaveLength(2);
      // A quarter of the countdown is gone: the sector ends at three o'clock.
      expect(sector(container)[0].getAttribute("d")).toContain(
        "A 135 135 0 0 1 293.469 160.398",
      );
    },
  );

  it("draws no sector before the countdown has moved", () => {
    const { container } = renderVinyle({
      type: "timer",
      countdown: { seconds: 5 },
    });

    expect(text(container)).toBe("5");
    expect(sector(container)).toHaveLength(0);
  });

  it("covers the whole record once the countdown is over", () => {
    const { container } = renderVinyle({
      type: "timer-disabled",
      countdown: { seconds: 3, elapsed: 4 },
    });

    expect(text(container)).toBe("0");
    expect(sector(container)[0].getAttribute("d")).toMatch(/A .* A .* Z$/);
  });

  it("keeps a question mark and no sector when disabled", () => {
    const { container } = renderVinyle({
      type: "disabled",
      countdown: { seconds: 5, elapsed: 2 },
    });

    expect(text(container)).toBe("?");
    expect(sector(container)).toHaveLength(0);
  });

  it("replaces the text with the album cover on reveal", () => {
    const { container } = renderVinyle({
      type: "reveal",
      coverSrc: "cover.jpg",
    });

    expect(cover(container)).toHaveAttribute("href", "cover.jpg");
    expect(container.querySelector("text")).not.toBeInTheDocument();
  });

  it("keeps the album cover upright, off the record that turns", () => {
    const { container } = renderVinyle({ type: "reveal", coverSrc: "c.jpg" });

    expect(container.querySelector(".vinyle-disc image")).toBeNull();
    expect(cover(container)).toBeInTheDocument();
  });

  it.each([
    [{}, "Disque en pause"],
    [{ playing: true }, "Disque en lecture"],
    [
      { type: "timer", countdown: { seconds: 5 } },
      "Temps restant : 5 secondes",
    ],
    [
      { type: "timer", countdown: { seconds: 5, elapsed: 4 } },
      "Temps restant : 1 seconde",
    ],
    [
      { type: "timer-disabled", countdown: { seconds: 3 } },
      "Un autre joueur répond : 3 secondes",
    ],
    [{ type: "reveal" }, "Pochette de l’album"],
    [{ type: "reveal", coverAlt: "Discovery" }, "Discovery"],
    [{ type: "disabled" }, "Buzz indisponible"],
  ])("is an image named after its state: %j", (props, name) => {
    renderVinyle(props);

    expect(screen.getByRole("img", { name })).toBeInTheDocument();
  });

  it("flags the music playing, for the sound beat circles to show", () => {
    const { rerender } = renderVinyle();
    expect(screen.getByRole("img")).not.toHaveAttribute("data-playing");

    rerender(<Vinyle playing />);
    expect(screen.getByRole("img")).toHaveAttribute("data-playing");
  });

  it("takes the default size unless asked for the large one", () => {
    const { rerender } = renderVinyle();
    expect(screen.getByRole("img")).toHaveAttribute("data-size", "default");

    rerender(<Vinyle size="large" />);
    expect(screen.getByRole("img")).toHaveAttribute("data-size", "large");
  });

  it("gives each record its own SVG definitions", () => {
    const { container } = render(
      <>
        <Vinyle />
        <Vinyle />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((node) => node.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lets the native attributes through to the root, and is not focusable", () => {
    renderVinyle({ id: "record" });

    expect(screen.getByRole("img")).toHaveAttribute("id", "record");
    expect(screen.getByRole("img")).not.toHaveAttribute("tabindex");
  });
});

// The sizes and the blending of the circles live in the stylesheet, which no
// rendering test can see through the stub.
describe("Vinyle stylesheet", () => {
  const css = fs
    .readFileSync(path.join(__dirname, "Vinyle.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("has the mobile and the desktop sizes", () => {
    expect(css).toMatch(/--vinyle-size:\s*272px/);
    expect(css).toMatch(
      /\.vinyle\[data-size="large"\]\s*\{\s*--vinyle-size:\s*326\.4px/,
    );
  });

  // Figma's soft light is not the browser's, which washes the screen out.
  // Overlay matches it, at 68% of the Figma opacity once softened.
  it("blends the circles into the screen the way Figma does", () => {
    expect(css).toMatch(/\.vinyle-beat\s*\{[^}]*mix-blend-mode:\s*overlay/);
    expect(css).toMatch(
      /opacity:\s*calc\(\s*var\(--vinyle-beat-opacity\) \* 0\.68 \* var\(--vinyle-beats-fade, 0\)/,
    );
    expect(css).not.toMatch(/soft-light/);
  });

  // Any of these on the root or on the circles would put them on a layer of
  // their own, and they would turn into flat white rings.
  it.each([
    "transform",
    "isolation",
    "will-change",
    "filter",
    "z-index",
    "transition",
    "animation",
  ])("never uses %s", (property) => {
    expect(css).not.toMatch(new RegExp(`(^|[;{\\s])${property}\\s*:`));
  });
});
