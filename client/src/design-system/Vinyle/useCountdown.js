import { useLayoutEffect, useRef, useState } from "react";

import { sectorPath } from "@design-system/Vinyle/geometry";

/**
 * Runs the countdown of the timer types: the sector grows smoothly from noon,
 * clockwise, written frame by frame into the paths of `sectorsRef`, and the
 * whole seconds left are returned for the digit. `onEnd` is called once, at
 * the exact length of the countdown; the record then stays at 0, its sector
 * full, until its type changes.
 *
 * A countdown starts over for each new `id` (or length); leaving the timer
 * types clears the sector. The sector carries the information, so it moves
 * even with reduced motion.
 *
 * `onLastMoments(ms)`, when given, is called once `leadMs` before the end,
 * with the time left: at once when one joins later than that.
 */
const useCountdown = ({
  counting,
  countdown,
  onEnd,
  onLastMoments,
  leadMs = 0,
  sectorsRef,
}) => {
  const { seconds, elapsed = 0, id } = countdown;
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil(seconds - elapsed)),
  );
  const progress = useRef(0);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const onLastMomentsRef = useRef(onLastMoments);
  onLastMomentsRef.current = onLastMoments;
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;

  const draw = (value) => {
    progress.current = value;
    const d = value > 0 ? sectorPath(value) : "";
    [...(sectorsRef.current?.children ?? [])].forEach((path) =>
      path.setAttribute("d", d),
    );
  };

  useLayoutEffect(() => {
    if (!counting) return undefined;

    const total = seconds * 1000;
    const already = Math.min(Math.max(0, elapsedRef.current * 1000), total);
    const start = performance.now() - already;
    const show = (ms) => {
      draw(total > 0 ? ms / total : 1);
      setRemaining(Math.max(0, Math.ceil((total - ms) / 1000)));
    };

    show(already);
    if (already >= total) return () => draw(0);

    let frame = null;
    const tick = (now) => {
      show(Math.min(now - start, total));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // A timeout rather than the frames: the end falls on the exact length,
    // even in a tab the browser has slowed down.
    const end = setTimeout(() => {
      cancelAnimationFrame(frame);
      show(total);
      onEndRef.current?.();
    }, total - already);
    const lead = setTimeout(
      () => onLastMomentsRef.current?.(Math.min(leadMs, total - already)),
      Math.max(0, total - already - leadMs),
    );

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(end);
      clearTimeout(lead);
      draw(0);
    };
    // `elapsed` is where a countdown starts, not a reason to start over.
  }, [counting, id, seconds]);

  return remaining;
};

export default useCountdown;
