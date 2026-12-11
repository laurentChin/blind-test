import { useId, useRef } from "react";
import PropTypes from "prop-types";

import VinyleDisc from "@design-system/Vinyle/VinyleDisc";
import useTurntable from "@design-system/Vinyle/useTurntable";

import "@design-system/Vinyle/Vinyle.css";

// One per `State` variant of the Figma component, in its order.
const VINYLE_TYPES = ["guess", "timer", "timer-disabled", "reveal", "disabled"];
const VINYLE_SIZES = ["default", "large"];

// The centre of the disc, in the coordinates of the drawing, and the radius of
// the album cover that replaces the label on reveal: 160px wide.
const CX = 158.469;
const CY = 160.398;
const COVER_R = 80;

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
 * `countdown` is read by the two timer types: `seconds` is its whole length,
 * `elapsed` how much of it is gone.
 *
 * While `playing`, the record turns at 33 rpm and the circles behind it beat
 * on the bass of `audio`, the `<audio>` element of the track, when it can be
 * analysed (same origin, or `crossorigin` with CORS on the server); otherwise,
 * or without it, they follow the pattern of the Figma prototype. The component
 * only listens to that element: playing and pausing it is the screen's job.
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
  coverSrc,
  coverAlt = "Pochette de l’album",
  audio,
  ...divProps
}) => {
  const id = useId();
  const discRef = useRef(null);
  const beatsRef = useRef(null);
  useTurntable({ discRef, beatsRef, playing, audio });
  const { seconds, elapsed = 0 } = countdown;
  const remaining = Math.max(0, Math.ceil(seconds - elapsed));
  const progress =
    seconds > 0 ? Math.min(1, Math.max(0, elapsed / seconds)) : 1;

  return (
    <div
      {...divProps}
      className="vinyle"
      data-type={type}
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
      <VinyleDisc
        ref={discRef}
        id={id}
        progress={isCountdown(type) ? progress : 0}
      />
      {/* A layer of its own: the record turns under it, and the label above
          stays upright — digit, question mark or album cover. */}
      <svg className="vinyle-layer" viewBox="0 0 317 319" aria-hidden="true">
        {type === "reveal" ? (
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
              className="vinyle-text"
              x={CX}
              y="162.4"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {isCountdown(type) ? remaining : "?"}
            </text>
          </>
        )}
      </svg>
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
  }),
  coverSrc: PropTypes.string,
  coverAlt: PropTypes.string,
  audio: PropTypes.instanceOf(
    typeof HTMLAudioElement === "undefined" ? Object : HTMLAudioElement,
  ),
};

export default Vinyle;
export { VINYLE_TYPES, VINYLE_SIZES };
