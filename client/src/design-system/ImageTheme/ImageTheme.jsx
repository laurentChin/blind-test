import PropTypes from "prop-types";

import defaultImage from "@design-system/ImageTheme/assets/default.webp";
import discoImage from "@design-system/ImageTheme/assets/disco.webp";
import disneyImage from "@design-system/ImageTheme/assets/disney.webp";
import eightiesNinetiesImage from "@design-system/ImageTheme/assets/eighties-nineties.webp";
import electroImage from "@design-system/ImageTheme/assets/electro.webp";
import filmMusicImage from "@design-system/ImageTheme/assets/film-music.webp";
import frenchVarietyImage from "@design-system/ImageTheme/assets/french-variety.webp";
import rapImage from "@design-system/ImageTheme/assets/rap.webp";
import reggaeImage from "@design-system/ImageTheme/assets/reggae.webp";
import rockImage from "@design-system/ImageTheme/assets/rock.webp";
import summerHitImage from "@design-system/ImageTheme/assets/summer-hit.webp";
import tvSeriesImage from "@design-system/ImageTheme/assets/tv-series.webp";

import "@design-system/ImageTheme/ImageTheme.css";

// One entry per `Theme` variant of the Figma component set, in its order. The
// round crop is baked into the asset, so the component only has to size it.
const THEMES = {
  default: defaultImage,
  disney: disneyImage,
  disco: discoImage,
  eightiesNineties: eightiesNinetiesImage,
  tvSeries: tvSeriesImage,
  filmMusic: filmMusicImage,
  frenchVariety: frenchVarietyImage,
  rap: rapImage,
  electro: electroImage,
  rock: rockImage,
  summerHit: summerHitImage,
  reggae: reggaeImage,
};

// Exported so callers, stories and tests iterate over the same lists the
// component accepts.
const THEME_IDS = Object.keys(THEMES);
// The steps of the size scale a theme is drawn at: the horizontal theme card,
// one's own theme, the theme grid, and the large image of the waiting room and desktop settings.
const THEME_SIZES = ["64", "90", "130", "180"];

// A theme with no illustration, or one this build does not know, shows the
// default image.
const illustrationOf = (value) =>
  THEME_IDS.includes(value) ? value : "default";

/**
 * The illustration of a music theme (Figma: `Image/Theme`).
 *
 * The image is decorative by default — it sits beside a title that names the
 * theme — so pass `alt` only where it stands alone.
 */
const ImageTheme = ({ theme = "default", size = "130", alt = "" }) => (
  <img
    className="image-theme"
    data-theme={theme}
    data-size={size}
    src={THEMES[theme]}
    alt={alt}
  />
);

ImageTheme.propTypes = {
  theme: PropTypes.oneOf(THEME_IDS),
  size: PropTypes.oneOf(THEME_SIZES),
  alt: PropTypes.string,
};

export default ImageTheme;
export { THEME_IDS, THEME_SIZES, illustrationOf };
