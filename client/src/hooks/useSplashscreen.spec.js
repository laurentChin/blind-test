import { renderHook, act } from "@testing-library/react";

import {
  useSplashscreen,
  SPLASHSCREEN_DURATION,
  SPLASHSCREEN_FADE_DURATION,
} from "@/hooks/useSplashscreen";

const mockReducedMotion = (reduce) => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: reduce });
};

describe("useSplashscreen", () => {
  const { matchMedia } = window;

  beforeEach(() => {
    jest.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = matchMedia;
  });

  it("shows the splash screen for one second", () => {
    const { result } = renderHook(() => useSplashscreen());

    expect(SPLASHSCREEN_DURATION).toBe(1000);
    expect(result.current.phase).toBe("showing");

    act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION - 1));
    expect(result.current.phase).toBe("showing");

    act(() => jest.advanceTimersByTime(1));
    expect(result.current.phase).toBe("leaving");
  });

  it("is done once it has faded out", () => {
    const { result } = renderHook(() => useSplashscreen());

    expect(result.current.fadeDuration).toBe(SPLASHSCREEN_FADE_DURATION);

    act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));
    act(() => jest.advanceTimersByTime(SPLASHSCREEN_FADE_DURATION - 1));
    expect(result.current.phase).toBe("leaving");

    act(() => jest.advanceTimersByTime(1));
    expect(result.current.phase).toBe("done");
  });

  it("does not fade when the user asks for reduced motion", () => {
    mockReducedMotion(true);
    const { result } = renderHook(() => useSplashscreen());

    expect(result.current.fadeDuration).toBe(0);

    act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));
    act(() => jest.advanceTimersByTime(0));
    expect(result.current.phase).toBe("done");
  });

  it("shows again on every load", () => {
    const first = renderHook(() => useSplashscreen());
    act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));
    act(() => jest.advanceTimersByTime(SPLASHSCREEN_FADE_DURATION));
    first.unmount();

    const { result } = renderHook(() => useSplashscreen());

    expect(result.current.phase).toBe("showing");
  });
});
