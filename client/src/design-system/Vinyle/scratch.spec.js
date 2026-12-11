import React, { createRef } from "react";
import { act, render } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";

// A stand-in for Web Audio, enough to count the strokes of the scratch.
const mockAudioContext = () => {
  const param = () => ({
    value: 0,
    setValueAtTime: jest.fn(),
    exponentialRampToValueAtTime: jest.fn(),
  });
  const node = () => ({ connect: jest.fn((next) => next) });
  const context = {
    state: "running",
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    createBuffer: (_, length) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: jest.fn(() => ({ ...node(), start: jest.fn() })),
    createBiquadFilter: () => ({ ...node(), Q: param(), frequency: param() }),
    createGain: () => ({ ...node(), gain: param() }),
  };
  window.AudioContext = jest.fn(() => context);
  return context;
};

describe("Vinyle scratch", () => {
  const { matchMedia } = window;
  let animate;
  let context;

  const setUp = (reduce = false) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: reduce });
    const ref = createRef();
    const { container } = render(<Vinyle ref={ref} />);
    return { ref, container };
  };

  beforeEach(() => {
    jest.useFakeTimers();
    animate = jest.fn();
    Element.prototype.animate = animate;
    navigator.vibrate = jest.fn();
    // The audio context is shared for good: the first test creates it.
    context ??= mockAudioContext();
  });

  afterEach(() => {
    jest.useRealTimers();
    delete Element.prototype.animate;
    delete navigator.vibrate;
    window.matchMedia = matchMedia;
  });

  it("resolves after 700 ms, when the answer timer may start", async () => {
    const { ref } = setUp();
    const done = jest.fn();

    act(() => {
      ref.current.scratch().then(done);
    });
    await act(async () => {
      jest.advanceTimersByTime(699);
    });
    expect(done).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(done).toHaveBeenCalled();
  });

  it("scratches the record and its label, on top of their rest angle", () => {
    const { ref, container } = setUp();

    act(() => {
      ref.current.scratch();
    });

    expect(animate).toHaveBeenCalledTimes(2);
    expect(animate.mock.contexts).toEqual([
      container.querySelector(".vinyle-disc"),
      container.querySelector(".vinyle-label-layer"),
    ]);
    const [keyframes, options] = animate.mock.calls[0];
    expect(keyframes.map(({ rotate }) => rotate)).toEqual([
      "0deg",
      "-34deg",
      "16deg",
      "-22deg",
      "6deg",
      "0deg",
    ]);
    expect(options).toEqual({ duration: 700, composite: "add" });
  });

  it("plays four strokes of noise and vibrates for 60 ms", () => {
    const { ref } = setUp();
    context.createBufferSource.mockClear();

    act(() => {
      ref.current.scratch();
    });

    expect(context.createBufferSource).toHaveBeenCalledTimes(4);
    expect(navigator.vibrate).toHaveBeenCalledWith(60);
  });

  it("keeps the sound but not the motion with reduced motion", () => {
    const { ref } = setUp(true);
    context.createBufferSource.mockClear();

    act(() => {
      ref.current.scratch();
    });

    expect(animate).not.toHaveBeenCalled();
    expect(context.createBufferSource).toHaveBeenCalledTimes(4);
  });

  it("brakes the record hard once the music is stopped", () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: false });
    jest.spyOn(console, "warn").mockImplementation(() => {});
    const ref = createRef();
    const { container, rerender } = render(<Vinyle ref={ref} playing />);
    const angle = () =>
      container
        .querySelector(".vinyle-disc")
        .style.getPropertyValue("--vinyle-angle");
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    rerender(<Vinyle ref={ref} />);
    act(() => {
      ref.current.scratch();
      jest.advanceTimersByTime(600);
    });
    const stopped = angle();
    act(() => {
      jest.advanceTimersByTime(200);
    });

    // Slowing down from 33 rpm would take more than a second.
    expect(angle()).toBe(stopped);
    console.warn.mockRestore();
  });
});
