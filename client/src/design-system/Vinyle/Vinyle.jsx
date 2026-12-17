import { useEffect, useId, useImperativeHandle, useRef } from "react";
import PropTypes from "prop-types";

import VinyleDisc from "@design-system/Vinyle/VinyleDisc";
import { CX, CY } from "@design-system/Vinyle/geometry";
import useCountdown from "@design-system/Vinyle/useCountdown";
import useFlip, { WIND_UP_MS } from "@design-system/Vinyle/useFlip";
import useTurntable from "@design-system/Vinyle/useTurntable";

import "@design-system/Vinyle/Vinyle.css";

// One per `State` variant of the Figma component, in its order.
const VINYLE_TYPES = ["guess", "timer", "timer-disabled", "reveal", "disabled"];
const VINYLE_SIZES = ["default", "large"];

// The radius of the album cover that replaces the label on reveal: 160px wide.
const COVER_R = 80;

// The buzz: the record goes back, forth, and twice more, damped, in 700 ms.
// Added to its angle of rest, on the `rotate` property: a transform would
// reach the circles' blending.
const SCRATCH_MS = 700;
const SCRATCH_KEYFRAMES = [
  { rotate: "0deg", easing: "cubic-bezier(.3,0,.2,1)" },
  { rotate: "-34deg", offset: 0.2, easing: "cubic-bezier(.4,0,.2,1)" },
  { rotate: "16deg", offset: 0.42, easing: "cubic-bezier(.4,0,.2,1)" },
  { rotate: "-22deg", offset: 0.62, easing: "cubic-bezier(.4,0,.2,1)" },
  { rotate: "6deg", offset: 0.82, easing: "ease-out" },
  { rotate: "0deg" },
];
const VIBRATION_MS = 60;
// The two strikes of the gong that ends the answer timer, the second when the
// record of the player who buzzed lands on the cover.
const GONG_STRIKES_MS = [0, 1000];
// Each new digit of the countdown lands with a small bounce.
const TICK_KEYFRAMES = [{ scale: 1.18 }, { scale: 1 }];
const TICK_OPTIONS = { duration: 260, easing: "cubic-bezier(.3,1.6,.5,1)" };

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const isCountdown = (type) => type === "timer" || type === "timer-disabled";

const secondsLabel = (count) => `${count} seconde${count > 1 ? "s" : ""}`;

const labelOf = ({ type, playing, remaining, coverAlt }) =>
  ({
    guess: playing ? "Disque en lecture" : "Disque en pause",
    timer: `Temps restant : ${secondsLabel(remaining)}`,
    "timer-disabled": `Un autre joueur répond : ${secondsLabel(remaining)}`,
    reveal: coverAlt,
    disabled: "Buzz indisponible",
  })[type];

/**
 * The record at the centre of the game screen (Figma: `Vinyle`).
 *
 * It is an image named after its state, and it is not clickable: the area that
 * buzzes belongs to the screen. It holds no game logic.
 *
 * The two timer types count down `countdown.seconds` (5 or 3, never assumed),
 * from `countdown.elapsed` when one joins late, and start over for each new
 * `countdown.id`. The sector fills smoothly, the digit drops each second, and
 * `onCountdownEnd` is called once at the end; the record then stays at 0, its
 * sector full, until the screen changes its type, which clears the sector.
 *
 * The record turns over on its own when `type` goes to `reveal`: it leans back
 * for 350 ms, then spins two turns and a half onto the album cover in 1 s,
 * easing out of the lean and into place. With
 * `countdownEnd="reveal"`, a `timer` leans back during its last 350 ms, so the
 * flip starts as soon as the screen turns to `reveal` at 0. Leaving `reveal`
 * flips it back to the record. `ref.current.appear()` grows the record from
 * ×0.85 in 500 ms, for the reveal to all. With reduced motion, the faces
 * cross-fade in 300 ms and nothing else moves.
 *
 * While `playing`, the record turns at 33 rpm and the circles behind it beat
 * on the bass of `audio`, the `<audio>` element of the track, when it can be
 * analysed (same origin, or `crossorigin` with CORS on the server); otherwise,
 * or without it, they follow the pattern of the Figma prototype. The component
 * only listens to that element: playing and pausing it is the screen's job.
 *
 * `ref.current.scratch()` is the buzz: the record brakes hard, scratches back
 * and forth, and the phone vibrates. It makes no sound: the screen plays it,
 * on the device everybody listens to. The screen stops the music itself, then
 * calls it; the returned promise resolves after 700 ms, when the answer timer
 * may start. With reduced motion, only the vibration remains.
 *
 * `ref.current.gong()` is the end of the answer timer, on the screens of the
 * players who did not buzz: at each of the two strikes of the gong, 1 s
 * apart, the circles come out from under the record, the small one first, then
 * melt into the backdrop, the second time slower. The record does not turn
 * over. It makes no sound either: the host's device plays it. The music
 * starting again ends the waves. With reduced motion, there are none.
 *
 * The circles blend into whatever is behind them. For that, the screen that
 * holds the background must set
 * `isolation: isolate` and no `transform`, and nothing between it and this
 * component may set a `transform`, an `opacity`, a `filter` or an `isolation`.
 * They also reach 76px past the record on each side (91px at the large size).
 */
const Vinyle = ({
  type = "guess",
  size = "default",
  playing = false,
  countdown = { seconds: 0 },
  countdownEnd,
  onCountdownEnd,
  coverSrc,
  coverAlt = "Pochette de l’album",
  audio,
  ref,
  ...divProps
}) => {
  const id = useId();
  const discRef = useRef(null);
  const beatsRef = useRef(null);
  const labelRef = useRef(null);
  const sectorsRef = useRef(null);
  const textRef = useRef(null);
  const recordRef = useRef(null);
  // During a flip, the face being left stays drawn until the record is
  // edge-on: `face` is the type drawn, `type` the one announced.
  const { face, windUp, appear } = useFlip({ recordRef, type });
  const counting = isCountdown(face);
  const remaining = useCountdown({
    counting,
    countdown,
    onEnd: onCountdownEnd,
    onLastMoments:
      type === "timer" && countdownEnd === "reveal" ? windUp : undefined,
    leadMs: WIND_UP_MS,
    sectorsRef,
  });

  useEffect(() => {
    if (counting && !prefersReducedMotion()) {
      textRef.current?.animate?.(TICK_KEYFRAMES, TICK_OPTIONS);
    }
  }, [counting, remaining]);
  const { brake, waves } = useTurntable({
    discRef,
    beatsRef,
    playing,
    audio,
  });

  useImperativeHandle(
    ref,
    () => ({
      scratch: () => {
        brake();
        navigator.vibrate?.(VIBRATION_MS);
        if (!prefersReducedMotion()) {
          [discRef.current, labelRef.current].forEach((layer) =>
            layer?.animate?.(SCRATCH_KEYFRAMES, {
              duration: SCRATCH_MS,
              composite: "add",
            }),
          );
        }
        return new Promise((resolve) => {
          setTimeout(resolve, SCRATCH_MS);
        });
      },
      appear,
      gong: () => waves(GONG_STRIKES_MS),
    }),
    [brake, appear, waves],
  );

  return (
    <div
      {...divProps}
      className="vinyle"
      data-type={face}
      data-size={size}
      data-playing={playing || undefined}
      role="img"
      aria-label={labelOf({ type, playing, remaining, coverAlt })}
    >
      <span ref={beatsRef} className="vinyle-beats" aria-hidden="true">
        <span className="vinyle-beat" />
        <span className="vinyle-beat" />
        <span className="vinyle-beat" />
      </span>
      {/* The record, apart from the circles: it alone flips and appears. */}
      <span ref={recordRef} className="vinyle-record">
        <VinyleDisc ref={discRef} sectorsRef={sectorsRef} id={id} />
        {/* A layer of its own: the record turns under it, and the label above
          stays upright — digit, question mark or album cover. */}
        <svg
          ref={labelRef}
          className="vinyle-layer vinyle-label-layer"
          viewBox="0 0 317 319"
          aria-hidden="true"
        >
          {face === "reveal" ? (
            coverSrc && (
              <>
                <clipPath id={`${id}-cover-clip`}>
                  <circle cx={CX} cy={CY} r={COVER_R} />
                </clipPath>
                <image
                  href={coverSrc}
                  x={CX - COVER_R}
                  y={CY - COVER_R}
                  width={COVER_R * 2}
                  height={COVER_R * 2}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${id}-cover-clip)`}
                />
              </>
            )
          ) : (
            <>
              <circle className="vinyle-core" cx={CX} cy={CY} r="37.8435" />
              <text
                ref={textRef}
                className="vinyle-text"
                x={CX}
                y="162.4"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {counting ? remaining : "?"}
              </text>
            </>
          )}
        </svg>
      </span>
    </div>
  );
};

Vinyle.propTypes = {
  type: PropTypes.oneOf(VINYLE_TYPES),
  size: PropTypes.oneOf(VINYLE_SIZES),
  playing: PropTypes.bool,
  countdown: PropTypes.shape({
    seconds: PropTypes.number.isRequired,
    elapsed: PropTypes.number,
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  }),
  countdownEnd: PropTypes.oneOf(["reveal"]),
  onCountdownEnd: PropTypes.func,
  coverSrc: PropTypes.string,
  coverAlt: PropTypes.string,
  ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  audio: PropTypes.instanceOf(
    typeof HTMLAudioElement === "undefined" ? Object : HTMLAudioElement,
  ),
};

export default Vinyle;
export { VINYLE_TYPES, VINYLE_SIZES };
