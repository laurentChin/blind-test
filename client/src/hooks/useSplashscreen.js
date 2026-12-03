import { useEffect, useState } from "react";

import { runViewTransition } from "@helpers/viewTransition";

const SPLASHSCREEN_DURATION = 1000;
const SPLASHSCREEN_FADE_DURATION = 300;

// The logo's flight: both fades, 30% longer.
const splashLogoDuration = (fadeDuration) => Math.round(fadeDuration * 2 * 1.3);

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Runs `update` in a view transition that moves the splash screen's logo to
 * the one of the screen under it (see SetupScreen.css).
 *
 * The flight outlasts both fades — the splash screen's out, the screen's in —
 * by 30%, so the logo lands, slowing down, after the screen that holds it is
 * fully visible. Every other fade is left to the stylesheets.
 */
const flyLogo = (update, fadeDuration) => {
  document.documentElement.style.setProperty(
    "--splash-logo-duration",
    `${splashLogoDuration(fadeDuration)}ms`,
  );
  runViewTransition("splash", update);
};

/**
 * The phase of the splash screen, on every full load of the site:
 * - "showing" for SPLASHSCREEN_DURATION: the logo and the tagline, alone;
 * - "leaving" for the fade duration: the tagline fades out while the logo
 *   flies to its place on the screen, then the screen fades in;
 * - "done" from then on.
 *
 * Client-side navigation keeps the app mounted, so it never comes back.
 *
 * `fadeDuration` is the length of each fade, 0 when the user asks for reduced
 * motion: the stylesheets take it as a custom property, so the CSS and the
 * phase change always agree. Reduced motion, or a browser without view
 * transitions, leaves the logo to fade with the tagline.
 */
function useSplashscreen() {
  const [phase, setPhase] = useState("showing");
  const [fadeDuration] = useState(() =>
    prefersReducedMotion() ? 0 : SPLASHSCREEN_FADE_DURATION,
  );

  useEffect(() => {
    if (phase === "done") return undefined;

    const timer = setTimeout(
      () => {
        if (phase === "leaving") {
          setPhase("done");
        } else if (fadeDuration > 0 && document.startViewTransition) {
          flyLogo(() => setPhase("leaving"), fadeDuration);
        } else {
          setPhase("leaving");
        }
      },
      phase === "showing" ? SPLASHSCREEN_DURATION : fadeDuration,
    );

    return () => clearTimeout(timer);
  }, [phase, fadeDuration]);

  return { phase, fadeDuration };
}

export {
  useSplashscreen,
  splashLogoDuration,
  SPLASHSCREEN_DURATION,
  SPLASHSCREEN_FADE_DURATION,
};
