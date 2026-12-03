import { useEffect, useState } from "react";

const SPLASHSCREEN_DURATION = 1000;
const SPLASHSCREEN_FADE_DURATION = 300;

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * The phase of the splash screen, on every full load of the site:
 * - "showing" for SPLASHSCREEN_DURATION: the logo and the tagline, alone;
 * - "leaving" for the fade duration: they fade out, then the screen fades in;
 * - "done" from then on.
 *
 * Client-side navigation keeps the app mounted, so it never comes back.
 *
 * `fadeDuration` is the length of each fade, 0 when the user asks for reduced
 * motion: the stylesheets take it as a custom property, so the CSS and the
 * phase change always agree.
 */
function useSplashscreen() {
  const [phase, setPhase] = useState("showing");
  const [fadeDuration] = useState(() =>
    prefersReducedMotion() ? 0 : SPLASHSCREEN_FADE_DURATION,
  );

  useEffect(() => {
    if (phase === "done") return undefined;

    const timer = setTimeout(
      () => setPhase(phase === "showing" ? "leaving" : "done"),
      phase === "showing" ? SPLASHSCREEN_DURATION : fadeDuration,
    );

    return () => clearTimeout(timer);
  }, [phase, fadeDuration]);

  return { phase, fadeDuration };
}

export { useSplashscreen, SPLASHSCREEN_DURATION, SPLASHSCREEN_FADE_DURATION };
