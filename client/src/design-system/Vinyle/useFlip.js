import { useCallback, useLayoutEffect, useRef, useState } from "react";

// The record leans back before it turns over: on the last 350 ms of a
// countdown that ends on the cover, or before any turn to the cover.
const WIND_UP_MS = 350;
// Anticipation: the further it leans against the spin, the more the spin is
// expected.
const LEAN = { angle: -35, scale: 0.92 };
const WIND_UP_OPTIONS = {
  duration: WIND_UP_MS,
  easing: "cubic-bezier(.4,0,.6,1)",
  fill: "forwards",
};

const turn = (angle, scale) =>
  `perspective(1100px) rotateY(${angle}deg) scale(${scale})`;
const keyframes = (angles, scales, offset) => [
  { transform: turn(angles[0], scales[0]) },
  { transform: turn(angles[1], scales[1]), offset },
  { transform: turn(angles[2], scales[2]) },
];

const WIND_UP = turn(LEAN.angle, LEAN.scale);

// Onto the cover, the record spins two turns and a half: slow out of the lean,
// fast in the middle, slow into its place, which it passes by a little before
// settling. The easings are per stretch, between two keyframes.
const SPIN_EASING = "cubic-bezier(.6,0,.2,1)";
const SETTLE_EASING = "cubic-bezier(.4,0,.6,1)";
const spin = (from, over, to) => [
  { transform: turn(from, LEAN.scale), easing: SPIN_EASING },
  { transform: turn(over, 1.06), offset: 0.8, easing: SETTLE_EASING },
  { transform: turn(to, 1) },
];

// One drawing of the record, two faces: the face changes when the record is
// seen edge-on, then the keyframes go on half a turn back, so that the new face
// is not drawn mirrored and the record ends flat, with nothing left on it.
// `edgeMs` is when these keyframes, with their easing, are edge-on: for the
// last time onto the cover (810°), the spin being on the record's side.
const FLIPS = {
  toCover: {
    before: spin(LEAN.angle, 914, 900),
    after: spin(LEAN.angle - 900, 14, 0),
    options: { duration: 1000 },
    edgeMs: 512,
  },
  toRecord: {
    before: keyframes([0, 192, 180], [1, 0.97, 1], 0.7),
    after: keyframes([-180, 12, 0], [1, 0.97, 1], 0.7),
    options: { duration: 900, easing: "cubic-bezier(.5,0,.25,1)" },
    edgeMs: 309,
  },
};

// With reduced motion, the faces cross-fade in 300 ms instead.
const FADE_MS = 300;
const FADE = [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }];

const APPEAR = [{ scale: 0.85 }, { scale: 1 }];
const APPEAR_OPTIONS = { duration: 500, easing: "cubic-bezier(.2,.8,.2,1)" };

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const isCover = (type) => type === "reveal";

/**
 * Turns the record over, on `recordRef`, when `type` goes to or from the
 * album cover, and returns the type to draw: the former one until the record
 * is edge-on.
 *
 * `windUp(ms)` leans the record back ahead of a turn to the cover; the turn
 * then starts from there. `appear()` grows the record from ×0.85 in 500 ms.
 * Only the record moves: never the circles behind it, nor their parents.
 */
const useFlip = ({ recordRef, type }) => {
  const [face, setFace] = useState(type);
  const windUpRef = useRef(null);
  const turning = isCover(type) !== isCover(face);

  const windUp = useCallback(
    (ms = WIND_UP_MS) => {
      const record = recordRef.current;
      if (windUpRef.current || prefersReducedMotion() || !record?.animate) {
        return;
      }
      windUpRef.current = record.animate(
        [{ transform: turn(0, 1) }, { transform: WIND_UP }],
        { ...WIND_UP_OPTIONS, duration: Math.max(0, Math.min(WIND_UP_MS, ms)) },
      );
    },
    [recordRef],
  );

  const appear = useCallback(() => {
    if (!prefersReducedMotion()) {
      recordRef.current?.animate?.(APPEAR, APPEAR_OPTIONS);
    }
  }, [recordRef]);

  useLayoutEffect(() => {
    const record = recordRef.current;
    let leaning = windUpRef.current;
    windUpRef.current = null;

    if (!turning) {
      leaning?.cancel();
      setFace(type);
      return undefined;
    }

    const show = () => setFace(type);
    if (!record?.animate) {
      show();
      return undefined;
    }

    const animations = [];
    const timers = [];
    const later = (ms, then) => timers.push(setTimeout(then, ms));

    if (prefersReducedMotion()) {
      animations.push(record.animate(FADE, { duration: FADE_MS }));
      later(FADE_MS / 2, show);
    } else {
      const flip = isCover(type) ? FLIPS.toCover : FLIPS.toRecord;
      // The lean holds until the turn starts from it.
      const start = () => {
        leaning?.cancel();
        const animation = record.animate(flip.before, flip.options);
        animations.push(animation);
        later(flip.edgeMs, () => {
          animation?.effect?.setKeyframes(flip.after);
          show();
        });
      };

      if (isCover(type) && !leaning) {
        windUp();
        leaning = windUpRef.current;
        windUpRef.current = null;
        later(WIND_UP_MS, start);
      } else {
        start();
      }
    }

    return () => {
      leaning?.cancel();
      timers.forEach(clearTimeout);
      animations.forEach((animation) => animation?.cancel());
    };
    // The face follows the type; it is no reason to turn again.
  }, [type]);

  return { face: turning ? face : type, windUp, appear };
};

export default useFlip;
export { WIND_UP_MS };
