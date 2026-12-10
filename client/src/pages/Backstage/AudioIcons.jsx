import React from "react";
import PropTypes from "prop-types";

import { useToast } from "@components/Toast/Toast";
import LogoMusicProvider from "@design-system/LogoMusicProvider/LogoMusicProvider";
import { previewShape } from "@pages/Backstage/PreviewButton";
import { AUDIO_PROVIDERS, trackShape } from "@pages/Backstage/tracks";

// A provider's logo for a track: opaque, and playing it, once an audio is
// validated there; faded otherwise.
const AudioIcon = ({ track, provider, connectedProvider, preview }) => {
  const showToast = useToast();
  const { id, name } = provider;

  if (!track.audioIds?.[id]) {
    return (
      <span className="Backstage-audio-missing">
        <LogoMusicProvider
          provider={id}
          size="30"
          alt={`No ${name} audio`}
        />
      </span>
    );
  }

  const isConnected = connectedProvider === id;
  const isPlaying = isConnected && preview.statusOf(track) === "playing";
  const label = `${isPlaying ? "Pause" : "Play"} the ${name} audio of ${track.title}`;

  return (
    <button
      type="button"
      className="Backstage-audio-icon"
      aria-label={label}
      aria-pressed={isPlaying}
      title={label}
      onClick={() => {
        if (!isConnected) {
          showToast(`Connect ${name} to listen to this audio`);
        } else if (preview.isReady) {
          preview.toggle(track);
        }
      }}
    >
      <LogoMusicProvider provider={id} size="30" alt="" />
    </button>
  );
};

const iconProps = {
  track: trackShape.isRequired,
  connectedProvider: PropTypes.string,
  preview: previewShape.isRequired,
};

AudioIcon.propTypes = {
  ...iconProps,
  provider: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
  }).isRequired,
};

// Which providers a track has a validated audio for, at a glance.
const AudioIcons = (props) => (
  <ul className="Backstage-audio-icons">
    {AUDIO_PROVIDERS.map((provider) => (
      <li key={provider.id}>
        <AudioIcon {...props} provider={provider} />
      </li>
    ))}
  </ul>
);

AudioIcons.propTypes = iconProps;

export { AudioIcon, AudioIcons };
