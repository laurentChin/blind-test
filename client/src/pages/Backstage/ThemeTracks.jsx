import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useLocation } from "react-router-dom";

import { ProviderSelect } from "@components/ProviderSelect/ProviderSelect";
import {
  MUSIC_PROVIDERS,
  getSelectedProvider,
  setSelectedProvider,
  useMusicProvider,
} from "@contexts/MusicProvider";
import { forgetAuthReturn, rememberAuthReturn } from "@helpers/authReturn";
import { useProviderAuth } from "@/hooks/useProviderAuth";
import { useTrackPreview } from "@/hooks/useTrackPreview";
import { MusicSearch } from "@pages/Backstage/MusicSearch";
import { PreviewButton, previewShape } from "@pages/Backstage/PreviewButton";
import { AudioIcons } from "@pages/Backstage/AudioIcons";
import { TrackEditDialog } from "@pages/Backstage/TrackEditDialog";
import { trackShape } from "@pages/Backstage/tracks";

const Tracks = ({
  tracks,
  connectedProvider,
  onEdit,
  onRemove,
  preview,
}) => (
  <section className="Backstage-tracks" aria-labelledby="tracks-title">
    <h3 id="tracks-title">Tracks ({tracks.length})</h3>
    {tracks.length === 0 ? (
      <p>No track yet: search the catalog below to add some.</p>
    ) : (
      <ol>
        {tracks.map((track) => (
          <li key={track.id} className="Backstage-track">
            <PreviewButton track={track} preview={preview} />
            <span>
              <strong>{track.title}</strong>
              <span>
                {track.performers.join(", ")} · {track.year}
              </span>
            </span>
            <AudioIcons
              track={track}
              connectedProvider={connectedProvider}
              preview={preview}
            />
            <button
              type="button"
              className="btn btn-ghost"
              aria-label={`Edit ${track.title}`}
              onClick={() => onEdit(track)}
            >
              Edit…
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              aria-label={`Remove ${track.title}`}
              onClick={() => onRemove(track)}
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
    )}
  </section>
);

Tracks.propTypes = {
  tracks: PropTypes.arrayOf(trackShape).isRequired,
  connectedProvider: PropTypes.string,
  onEdit: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  preview: previewShape.isRequired,
};

// A theme's tracks and the catalog search, with the music source they are
// listened to from.
const ThemeTracks = ({ tracks, onAdd, onRemove, onUpdate }) => {
  const [editedId, setEditedId] = useState(null);
  const { pathname } = useLocation();
  const [provider, setProvider] = useState(getSelectedProvider);
  const musicProvider = useMusicProvider();

  // Declared ahead of useProviderAuth: its effect is what may leave the page.
  useEffect(() => {
    if (provider === MUSIC_PROVIDERS.SPOTIFY) {
      rememberAuthReturn(pathname);
    }
  }, [provider, pathname]);

  const isAuthenticated = useProviderAuth(provider, musicProvider);
  const isConnected = Boolean(provider) && isAuthenticated;

  useEffect(() => {
    if (isConnected) {
      forgetAuthReturn();
    }
  }, [isConnected]);

  const preview = useTrackPreview({ musicProvider, provider, isConnected });

  // Looked up by id, so the dialog follows what a save reloads.
  const edited = tracks.find((track) => track.id === editedId);

  const changeSource = () => {
    setSelectedProvider("");
    setProvider("");
  };

  return (
    <>
      <section className="Backstage-source" aria-labelledby="source-title">
        <h3 id="source-title">Music source</h3>
        {isConnected ? (
          <p>
            Listening with{" "}
            {provider === MUSIC_PROVIDERS.APPLE_MUSIC
              ? "Apple Music"
              : "Spotify"}{" "}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={changeSource}
            >
              Change source
            </button>
          </p>
        ) : (
          <>
            <p>Connect a music source to listen to the tracks.</p>
            <ProviderSelect
              provider={provider}
              setProvider={setProvider}
              isAuthenticated={false}
            />
          </>
        )}
      </section>
      <Tracks
        tracks={tracks}
        connectedProvider={isConnected ? provider : undefined}
        onEdit={(track) => setEditedId(track.id)}
        onRemove={onRemove}
        preview={preview}
      />
      <MusicSearch tracks={tracks} onAdd={onAdd} preview={preview} />
      {edited && (
        <TrackEditDialog
          key={edited.id}
          track={edited}
          connectedProvider={isConnected ? provider : undefined}
          musicProvider={musicProvider}
          preview={preview}
          onUpdate={onUpdate}
          onClose={() => setEditedId(null)}
        />
      )}
    </>
  );
};

ThemeTracks.propTypes = {
  tracks: PropTypes.arrayOf(trackShape).isRequired,
  onAdd: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
};

export { ThemeTracks };
