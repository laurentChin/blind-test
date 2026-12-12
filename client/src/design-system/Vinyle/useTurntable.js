import { useCallback, useEffect, useRef } from "react";

import createBassMeter from "@design-system/Vinyle/bassMeter";
import checkSoundBeat from "@design-system/Vinyle/soundBeatGuard";

// 33 rpm: a turn in 1.8 s, in degrees per millisecond.
const SPEED = 360 / 1800;
// How long the platter takes to reach its speed, and to stop.
const SPIN_UP_MS = 500;
const SPIN_DOWN_MS = 1200;
// The hard stop of a buzz.
const BRAKE_MS = 160;
// The circles fade in when the music starts, and out faster when it stops.
const FADE_IN_MS = 200;
const FADE_OUT_MS = 120;
// How far each circle grows on a beat: outer, middle, small.
const BEAT_MAX = [0.2, 0.1, 0.08];

// The pattern of the Figma prototype, looped when the music can't be analysed:
// [moment, outer, middle, small] over 2 s, eased with cubic-bezier(.5,0,.5,1).
const FIGMA_LOOP_MS = 2000;
const FIGMA_KEYS = [
  [0, 1, 1, 1],
  [0.10967, 1.1, 1.1, 1.04],
  [0.25121, 1, 1, 1],
  [0.41589, 1.2, 1.1, 1.08],
  [0.5, 1, 1, 1],
  [1, 1, 1, 1],
];

// A CSS cubic-bezier(x1, y1, x2, y2) timing function, solved for x by
// Newton's method.
const cubicBezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const error = sampleX(t) - x;
      const slope = slopeX(t);
      if (Math.abs(error) < 1e-5 || !slope) break;
      t -= error / slope;
    }
    return sampleY(Math.min(1, Math.max(0, t)));
  };
};
const easeInOut = cubicBezier(0.5, 0, 0.5, 1);

const figmaScales = (ms) => {
  const moment = (ms % FIGMA_LOOP_MS) / FIGMA_LOOP_MS;
  const next = FIGMA_KEYS.findIndex(([at]) => moment <= at);
  const [from, to] = [FIGMA_KEYS[next - 1] ?? FIGMA_KEYS[0], FIGMA_KEYS[next]];
  const span = to[0] - from[0];
  const u = span ? easeInOut((moment - from[0]) / span) : 1;

  return [1, 2, 3].map((i) => from[i] + (to[i] - from[i]) * u);
};

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;

// Moves `current` toward `target`, as an exponential approach over `ms`.
const approach = (current, target, dt, ms) =>
  current + (target - current) * (1 - Math.exp(-dt / ms));

/**
 * Turns the record and beats the circles while `playing`: one animation frame
 * at a time, written into custom properties — `--vinyle-angle` on the disc,
 * `--vinyle-beat-scale` on each circle and `--vinyle-beats-fade` on their
 * group. Never through a CSS or a Web animation: the circles would leave the
 * screen's blending.
 *
 * The loop stops once everything is at rest.
 *
 * Returns `brake()`: once the music stops, the record then halts in 160 ms
 * rather than slowing down over 1.2 s, until it plays again.
 */
const useTurntable = ({ discRef, beatsRef, playing, audio }) => {
  const state = useRef({
    angle: 0,
    speed: 0,
    fade: 0,
    scales: [1, 1, 1],
    clock: 0,
    checked: false,
    braking: false,
  });
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const disc = discRef.current;
    const beats = beatsRef.current;
    if (!disc || !beats) return undefined;

    const motion = reducedMotion();
    const s = state.current;
    const meter = playing ? createBassMeter(audio) : () => null;
    let frame = null;
    let last = null;

    if (playing) {
      s.clock = 0;
      s.checked = false;
      s.braking = false;
    }

    const write = () => {
      disc.style.setProperty("--vinyle-angle", `${s.angle.toFixed(2)}deg`);
      beats.style.setProperty("--vinyle-beats-fade", s.fade.toFixed(3));
      [...beats.children].forEach((circle, i) =>
        circle.style.setProperty("--vinyle-beat-scale", s.scales[i].toFixed(4)),
      );
    };

    const tick = (now) => {
      const dt = last === null ? 16 : Math.min(now - last, 64);
      last = now;
      const still = motion?.matches ?? false;
      const on = playingRef.current;

      // The platter: the speed eases toward 33 rpm, or toward a stop.
      const target = on && !still ? SPEED : 0;
      s.speed = approach(
        s.speed,
        target,
        dt * 3,
        target > s.speed ? SPIN_UP_MS : s.braking ? BRAKE_MS : SPIN_DOWN_MS,
      );
      if (!on && s.speed < 1e-4) s.speed = 0;
      s.angle = (s.angle + s.speed * dt) % 360;

      // The circles: on the bass, else on the Figma pattern, never with
      // reduced motion. Back to rest, and out, when the music stops.
      let goal = [1, 1, 1];
      if (on && !still) {
        const level = meter();
        s.clock += dt;
        goal =
          level === null
            ? figmaScales(s.clock)
            : BEAT_MAX.map((max) => 1 + max * level);
      }
      s.scales = on
        ? goal
        : s.scales.map((scale, i) => approach(scale, goal[i], dt, 180));
      s.fade = still
        ? Number(on)
        : approach(s.fade, Number(on), dt, on ? FADE_IN_MS : FADE_OUT_MS);
      // An exponential approach never lands: snap it the last half percent.
      if (Math.abs(s.fade - Number(on)) < 0.01) s.fade = Number(on);

      write();

      if (
        process.env.NODE_ENV !== "production" &&
        on &&
        !s.checked &&
        s.fade > 0.9
      ) {
        s.checked = true;
        checkSoundBeat(beats);
      }

      const atRest =
        !on &&
        s.speed === 0 &&
        s.fade === 0 &&
        s.scales.every((scale) => Math.abs(scale - 1) < 1e-3);
      frame = atRest ? null : requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [discRef, beatsRef, playing, audio]);

  return useCallback(() => {
    state.current.braking = true;
  }, []);
};

export default useTurntable;
export { figmaScales };
