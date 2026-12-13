import React, { createRef } from "react";
import { act, render, screen } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";

const COVER = "/cover.jpg";

const advance = (ms) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

const record = (container) => container.querySelector(".vinyle-record");
const showsCover = (container) => Boolean(container.querySelector("image"));
const angles = (keyframes) =>
  keyframes.map(({ transform }) =>
    Number(/rotateY\((-?\d+)deg/.exec(transform)[1]),
  );

describe("Vinyle flip", () => {
  const { matchMedia } = window;
  let animations;

  const mockReducedMotion = (matches) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches });
  };

  // Every move the record makes, on which element, and what became of it.
  const movesOf = (element) =>
    animations.filter((animation) => animation.element === element);

  beforeEach(() => {
    jest.useFakeTimers();
    mockReducedMotion(false);
    animations = [];
    Element.prototype.animate = function animate(keyframes, options) {
      const animation = {
        element: this,
        keyframes,
        options,
        cancel: jest.fn(),
        effect: {
          setKeyframes: jest.fn((next) => {
            animation.keyframes = next;
          }),
        },
      };
      animations.push(animation);
      return animation;
    };
  });

  afterEach(() => {
    jest.useRealTimers();
    delete Element.prototype.animate;
    window.matchMedia = matchMedia;
  });

  it("leans back, then turns over onto the cover, spins and lands on the cover", () => {
    const { container, rerender } = render(<Vinyle coverSrc={COVER} />);
    rerender(<Vinyle type="reveal" coverSrc={COVER} />);

    const [lean] = movesOf(record(container));
    expect(lean.options).toMatchObject({ duration: 350, fill: "forwards" });
    expect(lean.keyframes.at(-1).transform).toContain("rotateY(-35deg)");
    // The announced state changes at once; the face, when edge-on.
    expect(screen.getByRole("img")).toHaveAccessibleName("Pochette de l’album");
    expect(showsCover(container)).toBe(false);

    advance(350);
    const flip = movesOf(record(container))[1];
    expect(lean.cancel).toHaveBeenCalled();
    // Two turns and a half from the lean, slow out of it and into place.
    expect(flip.options).toEqual({ duration: 1000 });
    expect(angles(flip.keyframes)).toEqual([-35, 914, 900]);
    expect(flip.keyframes[0].easing).toBe("cubic-bezier(.6,0,.2,1)");

    advance(511);
    expect(showsCover(container)).toBe(false);
    advance(1);
    expect(showsCover(container)).toBe(true);
    // Half a turn back, so that the cover is not mirrored and ends flat.
    expect(angles(flip.keyframes)).toEqual([-935, 14, 0]);
    expect(container.querySelector(".vinyle").dataset.type).toBe("reveal");
  });

  it("leans back during the last 350 ms of a countdown that ends on the cover", () => {
    const onCountdownEnd = jest.fn();
    const props = {
      countdown: { seconds: 5, id: "a" },
      countdownEnd: "reveal",
      onCountdownEnd,
      coverSrc: COVER,
    };
    const { container, rerender } = render(<Vinyle type="timer" {...props} />);

    advance(4649);
    expect(movesOf(record(container))).toHaveLength(0);
    advance(1);
    expect(movesOf(record(container))).toHaveLength(1);

    advance(350);
    expect(onCountdownEnd).toHaveBeenCalledTimes(1);
    rerender(<Vinyle type="reveal" {...props} />);

    // Already leaning: the flip starts at once, from there.
    const moves = movesOf(record(container));
    expect(moves).toHaveLength(2);
    expect(angles(moves[1].keyframes)[0]).toBe(-35);
    expect(container.querySelector("text").textContent).toBe("0");
    advance(512);
    expect(showsCover(container)).toBe(true);
    expect(container.querySelector("[data-sector]").getAttribute("d")).toBe("");
  });

  it("does not lean back at the end of another player's countdown", () => {
    const { container } = render(
      <Vinyle
        type="timer-disabled"
        countdown={{ seconds: 3, id: "a" }}
        countdownEnd="reveal"
      />,
    );

    advance(3000);

    expect(movesOf(record(container))).toHaveLength(0);
  });

  it("drops the lean when the countdown gives way to the question mark", () => {
    const props = {
      countdown: { seconds: 3, id: "a" },
      countdownEnd: "reveal",
    };
    const { container, rerender } = render(<Vinyle type="timer" {...props} />);
    advance(3000);

    rerender(<Vinyle type="guess" {...props} />);

    expect(movesOf(record(container))[0].cancel).toHaveBeenCalled();
  });

  it("turns back onto the record when leaving the cover, edge-on at 309 ms", () => {
    const { container, rerender } = render(
      <Vinyle type="reveal" coverSrc={COVER} />,
    );
    rerender(<Vinyle type="disabled" coverSrc={COVER} />);

    const [flip] = movesOf(record(container));
    expect(angles(flip.keyframes)).toEqual([0, 192, 180]);
    advance(308);
    expect(showsCover(container)).toBe(true);
    advance(1);
    expect(showsCover(container)).toBe(false);
    expect(angles(flip.keyframes)).toEqual([-180, 12, 0]);
  });

  it("moves the record only, never the circles", () => {
    const { container, rerender } = render(<Vinyle coverSrc={COVER} />);
    rerender(<Vinyle type="reveal" coverSrc={COVER} />);
    advance(2000);

    expect(
      animations.every((animation) => animation.element === record(container)),
    ).toBe(true);
    expect(
      animations.every(
        ({ options }) => !options.fill || options.duration === 350,
      ),
    ).toBe(true);
  });

  it("stops the flip when the type changes again", () => {
    const { container, rerender } = render(<Vinyle coverSrc={COVER} />);
    rerender(<Vinyle type="reveal" coverSrc={COVER} />);
    advance(700);

    rerender(<Vinyle type="guess" coverSrc={COVER} />);

    movesOf(record(container)).forEach((move) =>
      expect(move.cancel).toHaveBeenCalled(),
    );
    expect(showsCover(container)).toBe(false);
  });

  it("cross-fades the faces in 300 ms with reduced motion", () => {
    mockReducedMotion(true);
    const { container, rerender } = render(<Vinyle coverSrc={COVER} />);
    rerender(<Vinyle type="reveal" coverSrc={COVER} />);

    const moves = movesOf(record(container));
    expect(moves).toHaveLength(1);
    expect(moves[0].keyframes).toEqual([
      { opacity: 1 },
      { opacity: 0 },
      { opacity: 1 },
    ]);
    expect(moves[0].options).toEqual({ duration: 300 });
    advance(150);
    expect(showsCover(container)).toBe(true);
  });

  it("appears: the record grows from ×0.85 in 500 ms", () => {
    const ref = createRef();
    const { container } = render(
      <Vinyle ref={ref} type="reveal" coverSrc={COVER} />,
    );

    ref.current.appear();

    const [move] = movesOf(record(container));
    expect(move.keyframes).toEqual([{ scale: 0.85 }, { scale: 1 }]);
    expect(move.options.duration).toBe(500);
  });

  it("does not appear with reduced motion", () => {
    mockReducedMotion(true);
    const ref = createRef();
    render(<Vinyle ref={ref} type="reveal" coverSrc={COVER} />);

    ref.current.appear();

    expect(animations).toHaveLength(0);
  });
});
