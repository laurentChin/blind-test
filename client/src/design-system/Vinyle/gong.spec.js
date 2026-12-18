import React, { createRef } from "react";
import { act, render } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";
import gongWaves, {
  FURTHEST,
  HIDDEN,
} from "@design-system/Vinyle/gongWaves";

const fadeOf = (container) =>
  parseFloat(
    container
      .querySelector(".vinyle-beats")
      .style.getPropertyValue("--vinyle-beats-fade"),
  );
const scalesOf = (container) =>
  [...container.querySelectorAll(".vinyle-beat")].map((circle) =>
    parseFloat(circle.style.getPropertyValue("--vinyle-beat-scale")),
  );

const advance = (ms) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

describe("gongWaves", () => {
  const STRIKES = [0, 1000];

  it("starts each wave hidden under the record, the small circle first", () => {
    expect(gongWaves(0, STRIKES).scales).toEqual(HIDDEN);

    const { scales } = gongWaves(70, STRIKES);
    // Outer, middle, small.
    expect(scales[0]).toBeCloseTo(HIDDEN[0]);
    expect(scales[1]).toBeCloseTo(HIDDEN[1]);
    expect(scales[2]).toBeGreaterThan(HIDDEN[2]);
  });

  it("grows each circle to the furthest it goes with the music in 620 ms", () => {
    expect(gongWaves(140 + 620, STRIKES).scales).toEqual(FURTHEST);
  });

  it("hides them again for the second strike", () => {
    expect(gongWaves(1000, STRIKES)).toEqual({
      fade: 1,
      scales: HIDDEN,
      done: false,
    });
  });

  it("melts the last wave slower than the first", () => {
    const first = gongWaves(260 + 500, STRIKES).fade;
    const last = gongWaves(1000 + 260 + 500, STRIKES).fade;

    expect(last).toBeGreaterThan(first);
  });

  it("is done once the last wave has melted", () => {
    expect(gongWaves(1000 + 260 + 1299, STRIKES).done).toBe(false);
    expect(gongWaves(1000 + 260 + 1300, STRIKES)).toMatchObject({
      fade: 0,
      done: true,
    });
  });
});

describe("Vinyle gong", () => {
  const { matchMedia } = window;

  const setUp = ({ reduce = false, ...props } = {}) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: reduce });
    const ref = createRef();
    const utils = render(<Vinyle ref={ref} type="timer-disabled" {...props} />);
    return { ref, ...utils };
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = matchMedia;
    jest.restoreAllMocks();
  });

  it("shows the circles at each strike, then leaves them at rest", () => {
    const { ref, container } = setUp();

    act(() => {
      ref.current.gong();
    });
    advance(400);
    expect(fadeOf(container)).toBeGreaterThan(0.8);
    expect(scalesOf(container)[2]).toBeGreaterThan(1);

    advance(1000);
    // The second wave, coming out again.
    expect(fadeOf(container)).toBeGreaterThan(0.9);

    advance(2000);
    expect(fadeOf(container)).toBe(0);
    expect(scalesOf(container)).toEqual([1, 1, 1]);
  });

  it("does not turn the record over", () => {
    const { ref, container } = setUp();

    act(() => {
      ref.current.gong();
    });
    advance(2000);

    expect(container.querySelector(".vinyle")).toHaveAttribute(
      "data-type",
      "timer-disabled",
    );
  });

  it("makes no waves with reduced motion", () => {
    const { ref, container } = setUp({ reduce: true });

    act(() => {
      ref.current.gong();
    });
    advance(400);

    expect(fadeOf(container) || 0).toBe(0);
  });

  it("gives way to the sound beat when the music starts again, with no jump", () => {
    const { ref, container, rerender } = setUp();

    act(() => {
      ref.current.gong();
    });
    advance(600);
    const before = fadeOf(container);

    rerender(<Vinyle ref={ref} type="guess" playing />);
    advance(16);
    // The circles stay out, rather than vanish and fade in again.
    expect(fadeOf(container)).toBeGreaterThan(before - 0.05);

    advance(1500);
    // The music, not the waves: still out, long after they would have gone.
    expect(fadeOf(container)).toBe(1);
  });
});
