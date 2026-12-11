import React from "react";
import { act, render, screen } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";

const digit = (container) => container.querySelector("text").textContent;
const sectorOf = (container) =>
  container.querySelector("[data-sector]").getAttribute("d") ?? "";
const isFull = (container) => /A .* A .* Z$/.test(sectorOf(container));

const advance = (ms) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

describe("Vinyle countdown", () => {
  const { matchMedia } = window;
  let animate;

  const mockReducedMotion = (matches) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches });
  };

  beforeEach(() => {
    jest.useFakeTimers();
    mockReducedMotion(false);
    animate = jest.fn();
    Element.prototype.animate = animate;
  });

  afterEach(() => {
    jest.useRealTimers();
    delete Element.prototype.animate;
    window.matchMedia = matchMedia;
  });

  it.each([5, 3])("counts %d seconds down to 0, one each second", (seconds) => {
    const { container } = render(
      <Vinyle type="timer" countdown={{ seconds, id: "a" }} />,
    );
    const shown = [digit(container)];

    // The digit is redrawn at each frame, every 16 ms here: read it just after
    // each second.
    advance(20);
    for (let s = 0; s < seconds; s += 1) {
      advance(1000);
      shown.push(digit(container));
    }

    expect(shown).toEqual(
      Array.from({ length: seconds + 1 }, (_, i) => String(seconds - i)),
    );
  });

  it.each([5, 3])("ends once, at exactly %d seconds", (seconds) => {
    const onCountdownEnd = jest.fn();
    render(
      <Vinyle
        type="timer"
        countdown={{ seconds, id: "a" }}
        onCountdownEnd={onCountdownEnd}
      />,
    );

    advance(seconds * 1000 - 1);
    expect(onCountdownEnd).not.toHaveBeenCalled();

    advance(1);
    expect(onCountdownEnd).toHaveBeenCalledTimes(1);

    advance(5000);
    expect(onCountdownEnd).toHaveBeenCalledTimes(1);
  });

  it("grows the sector smoothly, from noon, clockwise", () => {
    const { container } = render(
      <Vinyle type="timer" countdown={{ seconds: 4, id: "a" }} />,
    );

    advance(1000);
    // A quarter: the arc ends near three o'clock.
    const [x, y] = sectorOf(container).split(" ").slice(-3, -1).map(Number);
    expect(x).toBeCloseTo(293.469, -1);
    expect(y).toBeCloseTo(160.398, -1);
  });

  it("stays at 0, its sector full, once over", () => {
    const { container } = render(
      <Vinyle type="timer-disabled" countdown={{ seconds: 3, id: "a" }} />,
    );

    advance(6000);

    expect(digit(container)).toBe("0");
    expect(isFull(container)).toBe(true);
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Un autre joueur répond : 0 seconde",
    );
  });

  it("starts over for a new id, not for a new object", () => {
    const { container, rerender } = render(
      <Vinyle type="timer" countdown={{ seconds: 5, id: "a" }} />,
    );
    advance(2000);

    rerender(<Vinyle type="timer" countdown={{ seconds: 5, id: "a" }} />);
    expect(digit(container)).toBe("3");

    rerender(<Vinyle type="timer" countdown={{ seconds: 3, id: "b" }} />);
    expect(digit(container)).toBe("3");
    expect(sectorOf(container)).toBe("");
  });

  it("starts late when the player joins during a countdown", () => {
    const { container } = render(
      <Vinyle type="timer" countdown={{ seconds: 5, elapsed: 3.5, id: "a" }} />,
    );

    expect(digit(container)).toBe("2");
    advance(1500);
    expect(digit(container)).toBe("0");
  });

  it.each(["guess", "reveal", "disabled"])(
    "clears the sector at once for %s",
    (type) => {
      const { container, rerender } = render(
        <Vinyle type="timer" countdown={{ seconds: 5, id: "a" }} />,
      );
      advance(2000);

      rerender(<Vinyle type={type} countdown={{ seconds: 5, id: "a" }} />);

      expect(sectorOf(container)).toBe("");
    },
  );

  it("bounces each new digit", () => {
    const { container } = render(
      <Vinyle type="timer" countdown={{ seconds: 3, id: "a" }} />,
    );
    animate.mockClear();

    advance(1020);

    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.contexts[0]).toBe(container.querySelector("text"));
    expect(animate.mock.calls[0]).toEqual([
      [{ scale: 1.18 }, { scale: 1 }],
      { duration: 260, easing: "cubic-bezier(.3,1.6,.5,1)" },
    ]);
  });

  it("fills the sector without bouncing with reduced motion", () => {
    mockReducedMotion(true);
    const { container } = render(
      <Vinyle type="timer" countdown={{ seconds: 2, id: "a" }} />,
    );

    advance(1000);

    expect(sectorOf(container)).not.toBe("");
    expect(animate).not.toHaveBeenCalled();
  });
});
