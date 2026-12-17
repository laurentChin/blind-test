import React, { createRef } from "react";
import { act, render } from "@testing-library/react";

import Vinyle from "@design-system/Vinyle/Vinyle";

describe("Vinyle scratch", () => {
  const { matchMedia } = window;
  let animate;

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
    window.AudioContext = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    delete Element.prototype.animate;
    delete navigator.vibrate;
    delete window.AudioContext;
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

  it("vibrates for 60 ms, and leaves the sound to the host's device", () => {
    const { ref } = setUp();

    act(() => {
      ref.current.scratch();
    });

    expect(navigator.vibrate).toHaveBeenCalledWith(60);
    expect(window.AudioContext).not.toHaveBeenCalled();
  });

  it("keeps the vibration but not the motion with reduced motion", () => {
    const { ref } = setUp(true);

    act(() => {
      ref.current.scratch();
    });

    expect(animate).not.toHaveBeenCalled();
    expect(navigator.vibrate).toHaveBeenCalledWith(60);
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
