import React, { useEffect } from "react";
import PropTypes from "prop-types";

import CardMusicSelection from "@design-systems/CardMusicSelection/CardMusicSelection";
import { MUSIC_PROVIDERS, setSelectedProvider } from "@contexts/MusicProvider";
import { preload as preloadAppleMusic } from "@contexts/AppleMusic";

import "@components/ProviderSelect/ProviderSelect.css";

// The providers the app can play from today. The design system draws Deezer
// and YouTube Music too: they join this list once a context backs them.
const PROVIDERS = [
  { id: MUSIC_PROVIDERS.SPOTIFY, testId: "select-spotify-btn" },
  { id: MUSIC_PROVIDERS.APPLE_MUSIC, testId: "select-apple-music-btn" },
];

/**
 * The music sources, one `Card/Music selection` each.
 *
 * Picking a source signs in to it (see `useProviderAuth`). Picking it again
 * goes on with it once it is connected — `onConnected` — or, while it isn't,
 * lets it go, so a sign-in that was dismissed can be started over.
 */
const ProviderSelect = ({
  provider,
  setProvider,
  isAuthenticated,
  onConnected,
}) => {
  useEffect(() => {
    preloadAppleMusic();
  }, []);

  const pick = (id) => {
    if (provider === id) {
      if (isAuthenticated) {
        onConnected?.();
        return;
      }

      setSelectedProvider("");
      setProvider("");
      return;
    }

    setSelectedProvider(id);
    setProvider(id);
  };

  return (
    <div className="provider-grid">
      {PROVIDERS.map(({ id, testId }) => (
        <CardMusicSelection
          key={id}
          provider={id}
          data-testid={testId}
          selected={provider === id}
          onClick={() => pick(id)}
        />
      ))}
    </div>
  );
};

ProviderSelect.propTypes = {
  provider: PropTypes.string,
  setProvider: PropTypes.func.isRequired,
  isAuthenticated: PropTypes.bool,
  onConnected: PropTypes.func,
};

export { ProviderSelect };
