import PropTypes from "prop-types";

import appleMusicLogo from "@design-systems/LogoMusicProvider/assets/apple-music.png";
import deezerLogo from "@design-systems/LogoMusicProvider/assets/deezer.png";
import spotifyLogo from "@design-systems/LogoMusicProvider/assets/spotify.png";
import youtubeMusicLogo from "@design-systems/LogoMusicProvider/assets/youtube-music.png";

import "@design-systems/LogoMusicProvider/LogoMusicProvider.css";

// One entry per `Provider` variant of the Figma component set. The brand
// shape, its colors and its corner radius all live inside the asset, so the
// component only has to size it.
const PROVIDERS = {
  spotify: { name: "Spotify", src: spotifyLogo },
  deezer: { name: "Deezer", src: deezerLogo },
  appleMusic: { name: "Apple Music", src: appleMusicLogo },
  youtubeMusic: { name: "YouTube Music", src: youtubeMusicLogo },
};

// Exported so callers, stories and tests iterate over the same list the
// component accepts. Ids match `MUSIC_PROVIDERS` in contexts/MusicProvider.
const MUSIC_PROVIDER_IDS = Object.keys(PROVIDERS);

// The brand names, for the components that write a provider next to its logo
// — `Card/Music selection` — so the spelling lives in one place.
const MUSIC_PROVIDER_NAMES = Object.fromEntries(
  MUSIC_PROVIDER_IDS.map((id) => [id, PROVIDERS[id].name]),
);

// The two steps of the image scale the logo renders at: `lg` is the size of
// the Figma component, `2xs` the one of its instance in `Navigation/Top bar`.
const LOGO_SIZES = ["lg", "2xs"];

/**
 * The logo of a music provider.
 *
 * `alt` defaults to "Logo <provider>". Pass `alt=""` where the provider is
 * already written next to the logo, so a screen reader doesn't say it twice.
 */
const LogoMusicProvider = ({ provider, alt, size = "lg" }) => {
  const { name, src } = PROVIDERS[provider];

  return (
    <img
      className="logo-music-provider"
      data-provider={provider}
      data-size={size}
      src={src}
      alt={alt ?? `Logo ${name}`}
    />
  );
};

LogoMusicProvider.propTypes = {
  provider: PropTypes.oneOf(MUSIC_PROVIDER_IDS).isRequired,
  alt: PropTypes.string,
  size: PropTypes.oneOf(LOGO_SIZES),
};

export default LogoMusicProvider;
export { LOGO_SIZES, MUSIC_PROVIDER_IDS, MUSIC_PROVIDER_NAMES };
