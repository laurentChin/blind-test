import { renderHook, act } from "@testing-library/react";

import {
  useSplashscreen,
  SPLASHSCREEN_DURATION,
  SPLASHSCREEN_FADE_DURATION,
  splashLogoDuration,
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
  describe("with view transitions", () => {
    const root = document.documentElement;

    beforeEach(() => {
      document.startViewTransition = jest.fn((update) => {
        update();
        return { finished: Promise.resolve() };
      });
    });

    afterEach(() => {
      delete document.startViewTransition;
      delete root.dataset.viewTransition;
      root.style.removeProperty("--splash-logo-duration");
    });

    it("flies the logo 30% longer than both fades", () => {
      expect(splashLogoDuration(SPLASHSCREEN_FADE_DURATION)).toBe(780);
    });

    it("moves the logo in a transition as the splash screen leaves", () => {
      const { result } = renderHook(() => useSplashscreen());

      act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));

      expect(document.startViewTransition).toHaveBeenCalledTimes(1);
      expect(result.current.phase).toBe("leaving");
      expect(root.dataset.viewTransition).toBe("splash");
      expect(root.style.getPropertyValue("--splash-logo-duration")).toBe(
        `${splashLogoDuration(SPLASHSCREEN_FADE_DURATION)}ms`,
      );
    });

    it("lets the screen's styles go once the transition is over", async () => {
      renderHook(() => useSplashscreen());

      await act(async () => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));

      expect(root.dataset.viewTransition).toBeUndefined();
    });

    it("runs no transition when the user asks for reduced motion", () => {
      mockReducedMotion(true);
      const { result } = renderHook(() => useSplashscreen());

      act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));

      expect(document.startViewTransition).not.toHaveBeenCalled();
      expect(result.current.phase).toBe("leaving");
    });
  });
});
