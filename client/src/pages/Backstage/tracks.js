// What the backstage's screens share about a theme's tracks.
import PropTypes from "prop-types";

import { MUSIC_PROVIDERS } from "@contexts/MusicProvider";

const AUDIO_PROVIDERS = [
  { id: MUSIC_PROVIDERS.SPOTIFY, name: "Spotify" },
  { id: MUSIC_PROVIDERS.APPLE_MUSIC, name: "Apple Music" },
];

const trackShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  performers: PropTypes.arrayOf(PropTypes.string).isRequired,
  year: PropTypes.number.isRequired,
  audioIds: PropTypes.objectOf(PropTypes.string),
});

export { AUDIO_PROVIDERS, trackShape };
