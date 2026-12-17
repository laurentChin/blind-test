import React, { useMemo } from "react";
import PropTypes from "prop-types";
import QRCodeGenerator from "qrcode";

import "@components/QrCode/QrCode.css";

// The three paths of the K of the app logo (design-system/LogoApp), on its own
// 338px square: the glyph spans x 91–264 and y 82–256.
const GLYPH_VIEW_BOX = "91 82 173 174";
const GLYPH_PATHS = [
  "M130.034 236.866L93.5003 200.332L203.345 85.618C205.232 83.6481 207.841 82.5341 210.568 82.5341L255.775 82.5342C264.605 82.5342 269.102 93.1423 262.962 99.4879L130.034 236.866Z",
  "M155.013 188.429L197.304 158.749L263.222 239.685C268.542 246.218 263.894 256 255.468 256L209.607 256C206.421 256 203.425 254.482 201.541 251.912L155.013 188.429Z",
  "M91.3496 92C91.3496 86.4771 95.8268 82 101.35 82H133.016C138.539 82 143.016 86.4772 143.016 92V245.943C143.016 251.466 138.539 255.943 133.016 255.943H101.35C95.8268 255.943 91.3496 251.466 91.3496 245.943V92Z",
];

const EYE = 7;
// The light margin scanners need around a code (ISO/IEC 18004), in modules.
const QUIET_ZONE = 4;
// The share of the code's side left to the logo, which hides the modules under
// it: the highest error correction level absorbs the loss.
const LOGO_SHARE = 0.27;

/**
 * The QR code of a link, drawn as an SVG: dark modules on white and the K of
 * the app, in pink, at the centre. The eyes are as dark as the modules:
 * scanners find a code by them, and lose it if their centre reads as light.
 *
 * It takes the width it is given and stays square.
 */
const QrCode = ({ value }) => {
  const { size, modulesPath, eyes, logo } = useMemo(() => {
    const { modules } = QRCodeGenerator.create(value, {
      errorCorrectionLevel: "H",
    });
    const count = modules.size;
    const eyeOrigins = [
      [0, 0],
      [count - EYE, 0],
      [0, count - EYE],
    ];
    const inEye = (column, row) =>
      eyeOrigins.some(
        ([x, y]) =>
          column >= x && column < x + EYE && row >= y && row < y + EYE,
      );
    const logoSide = count * LOGO_SHARE;
    const logoStart = (count - logoSide) / 2;
    const inLogo = (column, row) =>
      column + 1 > logoStart &&
      column < logoStart + logoSide &&
      row + 1 > logoStart &&
      row < logoStart + logoSide;

    let path = "";
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (
          modules.get(row, column) &&
          !inEye(column, row) &&
          !inLogo(column, row)
        ) {
          path += `M${column} ${row}h1v1h-1z`;
        }
      }
    }

    return {
      size: count,
      modulesPath: path,
      eyes: eyeOrigins,
      logo: { start: logoStart, side: logoSide },
    };
  }, [value]);

  return (
    <svg
      className="qr-code"
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${size + 2 * QUIET_ZONE} ${size + 2 * QUIET_ZONE}`}
      role="img"
      aria-label="QR code pour rejoindre la partie"
      shapeRendering="crispEdges"
    >
      <rect
        className="qr-code-background"
        x={-QUIET_ZONE}
        y={-QUIET_ZONE}
        width={size + 2 * QUIET_ZONE}
        height={size + 2 * QUIET_ZONE}
      />
      <path className="qr-code-modules" d={modulesPath} />
      {eyes.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <path
            className="qr-code-modules"
            fillRule="evenodd"
            d={`M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z`}
          />
          <rect
            className="qr-code-modules qr-code-eye"
            x={x + 2}
            y={y + 2}
            width="3"
            height="3"
          />
        </g>
      ))}
      <svg
        className="qr-code-logo"
        x={logo.start}
        y={logo.start}
        width={logo.side}
        height={logo.side}
        viewBox={GLYPH_VIEW_BOX}
        aria-hidden="true"
      >
        {GLYPH_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </svg>
  );
};

QrCode.propTypes = {
  value: PropTypes.string.isRequired,
};

export { QrCode };
