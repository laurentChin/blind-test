import React from "react";
import PropTypes from "prop-types";

import ImageTheme, { THEME_IDS } from "@design-system/ImageTheme/ImageTheme";

const LABELS = {
  default: "Default",
  disney: "Disney",
  disco: "Disco",
  eightiesNineties: "80s & 90s",
  tvSeries: "TV series",
  filmMusic: "Film music",
  frenchVariety: "French variety",
  rap: "Rap",
  electro: "Electro",
  rock: "Rock",
  summerHit: "Summer hits",
  reggae: "Reggae",
};

// A theme with no illustration, or one this build does not know, shows the
// default image.
const illustrationOf = (value) =>
  THEME_IDS.includes(value) ? value : "default";

const IllustrationPicker = ({ value, onChange }) => (
  <fieldset className="Backstage-illustrations">
    <legend>Illustration</legend>
    {THEME_IDS.map((id) => (
      <label key={id} className="Backstage-illustration-option">
        <input
          type="radio"
          name="illustration"
          value={id}
          checked={illustrationOf(value) === id}
          onChange={() => onChange(id)}
        />
        <ImageTheme theme={id} size="64" />
        <span>{LABELS[id]}</span>
      </label>
    ))}
  </fieldset>
);

IllustrationPicker.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export { IllustrationPicker, illustrationOf };
