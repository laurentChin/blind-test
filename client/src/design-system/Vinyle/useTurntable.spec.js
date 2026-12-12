import React from "react";
import { act, render } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";
import { figmaScales } from "@design-system/Vinyle/useTurntable";

// jsdom has no media queries: reduced motion is whatever a test says.
const mockReducedMotion = (matches) => {
  window.matchMedia = jest.fn().mockReturnValue({ matches });
};

const angleOf = (container) =>
  parseFloat(
    container
      .querySelector(".vinyle-disc")
      .style.getPropertyValue("--vinyle-angle"),
  );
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

describe("Vinyle turntable", () => {
  const { matchMedia } = window;

  beforeEach(() => {
    jest.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = matchMedia;
  });

  // The record is drawn alone here, with no screen behind it: the guard would
  // say so. It has its own tests below.
  beforeEach(() => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    console.warn.mockRestore();
  });

  it("turns at 33 rpm once up to speed", () => {
    const { container } = render(<Vinyle playing />);

    advance(3000);
    const before = angleOf(container);
    advance(900);

    // Half a turn in 900 ms.
    expect((angleOf(container) - before + 360) % 360).toBeCloseTo(180, -1);
  });

  it("shows the circles while the music plays, and only then", () => {
    const { container, rerender } = render(<Vinyle playing />);

    advance(1000);
    expect(fadeOf(container)).toBeCloseTo(1, 2);

    rerender(<Vinyle />);
    advance(1000);
    expect(fadeOf(container)).toBe(0);
  });

  it("stops the record gently, then keeps its angle", () => {
    const { container, rerender } = render(<Vinyle playing />);
    advance(2000);

    rerender(<Vinyle />);
    advance(100);
    const braking = angleOf(container);
    advance(5000);
    const stopped = angleOf(container);
    advance(1000);

    expect(stopped).not.toBe(braking);
    expect(angleOf(container)).toBe(stopped);
  });

  it("stops asking for frames once at rest", () => {
    const { rerender } = render(<Vinyle playing />);
    advance(1000);

    rerender(<Vinyle />);
    advance(10000);

    expect(jest.getTimerCount()).toBe(0);
  });

  it("beats on the Figma pattern without a track to analyse", () => {
    const { container } = render(<Vinyle playing />);
    let largest = [1, 1, 1];

    for (let ms = 0; ms < 2000; ms += 16) {
      advance(16);
      largest = scalesOf(container).map((scale, i) =>
        Math.max(scale, largest[i]),
      );
    }

    expect(largest[0]).toBeCloseTo(1.2, 1);
    expect(largest[1]).toBeCloseTo(1.1, 1);
    expect(largest[2]).toBeCloseTo(1.08, 1);
  });

  it("leaves alone a cross-origin track it may not analyse", () => {
    const AudioContext = jest.fn();
    window.AudioContext = AudioContext;
    const audio = new Audio("https://elsewhere.example/track.mp3");

    render(<Vinyle playing audio={audio} />);
    advance(100);

    expect(AudioContext).not.toHaveBeenCalled();
    delete window.AudioContext;
  });

  it("neither turns nor beats with reduced motion, but shows the circles", () => {
    mockReducedMotion(true);
    const { container } = render(<Vinyle playing />);

    advance(2000);

    expect(angleOf(container)).toBe(0);
    expect(scalesOf(container)).toEqual([1, 1, 1]);
    expect(fadeOf(container)).toBe(1);
  });
});

describe("Figma sound beat pattern", () => {
  it.each([
    [0, [1, 1, 1]],
    [219.34, [1.1, 1.1, 1.04]],
    [831.78, [1.2, 1.1, 1.08]],
    [1000, [1, 1, 1]],
    [2831.78, [1.2, 1.1, 1.08]],
  ])("reaches its keyframe at %d ms", (ms, scales) => {
    figmaScales(ms).forEach((scale, i) => expect(scale).toBeCloseTo(scales[i]));
  });
});

describe("Sound beat guard", () => {
  let warn;

  beforeEach(() => {
    jest.useFakeTimers();
    window.matchMedia = jest.fn().mockReturnValue({ matches: false });
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    warn.mockRestore();
  });

  it("stays quiet on an isolated, still screen", () => {
    render(
      <div style={{ isolation: "isolate" }}>
        <Vinyle playing />
      </div>,
    );
    advance(1000);

    expect(warn).not.toHaveBeenCalled();
  });

  it("warns once when the screen is not isolated", () => {
    render(<Vinyle playing />);
    advance(3000);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/écran sans isolation/);
  });

  it("warns when something between the screen and the record moves", () => {
    render(
      <div style={{ isolation: "isolate" }}>
        <div style={{ transform: "scale(1.2)" }}>
          <Vinyle playing />
        </div>
      </div>,
    );
    advance(1000);

    expect(warn).toHaveBeenCalledTimes(1);
  });
});
