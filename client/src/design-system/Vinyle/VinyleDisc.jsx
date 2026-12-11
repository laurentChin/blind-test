import PropTypes from "prop-types";

// The drawing of the record, in the coordinates of the Figma export: a 317 × 319
// box around a disc of radius 136, the rest being room for its halo.
const CX = 158.469;
const CY = 160.398;
const R = 136;
// The radius of the album cover that replaces the label on reveal: 160px wide.
const COVER_R = 80;

const DARK_GROOVES = [125.357, 111.165, 93.4261, 79.2348];
const LIGHT_GROOVES = [117.67, 104.407, 87.828, 74.5651, 54.6708];

// A wedge from noon, clockwise, over `progress` (0 to 1) of the record. A single
// arc cannot draw a full turn, so that one takes two halves.
const sectorPath = (progress) => {
  if (progress >= 1) {
    return `M ${CX} ${CY - R} A ${R} ${R} 0 1 1 ${CX} ${CY + R} A ${R} ${R} 0 1 1 ${CX} ${CY - R} Z`;
  }

  const angle = progress * 2 * Math.PI;
  const x = Number((CX + R * Math.sin(angle)).toFixed(3));
  const y = Number((CY - R * Math.cos(angle)).toFixed(3));

  return `M ${CX} ${CY} L ${CX} ${CY - R} A ${R} ${R} 0 ${progress > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
};

// The colors written here are the scenery of the record, on purpose outside the
// tokens. The ones that carry meaning are in the stylesheet.
const VinyleDisc = ({ ref, id, progress = 0, coverSrc }) => {
  const halo = `${id}-halo`;
  const sheen = `${id}-sheen`;
  const blueBlur = `${id}-blue-blur`;
  const pinkBlur = `${id}-pink-blur`;
  const coverClip = `${id}-cover-clip`;

  return (
    <svg
      ref={ref}
      className="vinyle-layer vinyle-disc"
      viewBox="0 0 317 319"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <filter
          id={halo}
          x="0"
          y="1.9279"
          width="316.939"
          height="316.939"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feMorphology
            in="SourceAlpha"
            operator="dilate"
            radius="5.91304"
            result="spread"
          />
          <feGaussianBlur in="spread" stdDeviation="8.27826" />
          <feComposite in2="SourceAlpha" operator="out" />
          <feColorMatrix
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.35 0"
            result="glow"
          />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient
          id={sheen}
          x1="294.47"
          y1="24.3975"
          x2="294.47"
          y2="296.397"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="white" stopOpacity="0" />
          <stop offset="0.25" stopColor="white" stopOpacity="0.0706" />
          <stop offset="0.5" stopColor="white" stopOpacity="0" />
          <stop offset="0.75" stopColor="white" stopOpacity="0.0706" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <filter
          id={blueBlur}
          x="131.117"
          y="141.774"
          width="172.925"
          height="169.559"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="21.287" />
        </filter>
        <filter
          id={pinkBlur}
          x="13.337"
          y="0"
          width="173.719"
          height="171.183"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="21.287" />
        </filter>
        <clipPath id={coverClip}>
          <circle cx={CX} cy={CY} r={COVER_R} />
        </clipPath>
      </defs>

      {/* The halo is cast by the opaque disc. The Figma export hangs it on the
          sheen above, which is nearly transparent and would cast almost none. */}
      <circle cx={CX} cy={CY} r={R} fill="#111113" filter={`url(#${halo})`} />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${sheen})`} />

      <g stroke="black" strokeWidth="2.36522" opacity="0.3">
        {DARK_GROOVES.map((r) => (
          <circle key={r} cx={CX} cy={CY} r={r} />
        ))}
      </g>
      <circle
        cx={CX}
        cy={CY}
        r="58.5391"
        stroke="white"
        strokeWidth="1.18261"
        opacity="0.12"
      />
      <g stroke="white" strokeOpacity="0.2" strokeWidth="1.18261">
        {LIGHT_GROOVES.map((r) => (
          <circle key={r} cx={CX} cy={CY} r={r} opacity={r < 60 ? 0.12 : 0.3} />
        ))}
      </g>

      <g opacity="0.3" filter={`url(#${blueBlur})`}>
        <ellipse
          cx="217.58"
          cy="226.554"
          rx="53.2174"
          ry="29.5652"
          transform="rotate(42.8823 217.58 226.554)"
          fill="#4AA3FF"
        />
      </g>
      {/* The countdown sector sits between the two reflections. */}
      {progress > 0 &&
        [1, 0.31].map((opacity) => (
          <path
            key={opacity}
            className="vinyle-sector"
            data-sector
            d={sectorPath(progress)}
            fill="white"
            fillOpacity={opacity}
          />
        ))}
      <g opacity="0.25" filter={`url(#${pinkBlur})`}>
        <ellipse
          cx="100.197"
          cy="85.5915"
          rx="53.2174"
          ry="31.2798"
          transform="rotate(43.2913 100.197 85.5915)"
          fill="#FF77B0"
        />
      </g>

      <circle className="vinyle-label" cx={CX} cy={CY} r="57.9478" />
      <circle cx={CX} cy={CY} r="43.7565" fill="#47435A" />
      {coverSrc && (
        <image
          href={coverSrc}
          x={CX - COVER_R}
          y={CY - COVER_R}
          width={COVER_R * 2}
          height={COVER_R * 2}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${coverClip})`}
        />
      )}
    </svg>
  );
};

VinyleDisc.propTypes = {
  ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  id: PropTypes.string.isRequired,
  progress: PropTypes.number,
  coverSrc: PropTypes.string,
};

export default VinyleDisc;
