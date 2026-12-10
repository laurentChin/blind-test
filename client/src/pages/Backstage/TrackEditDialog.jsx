import React, { useEffect, useId, useState } from "react";
import PropTypes from "prop-types";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import { PreviewButton, previewShape } from "@pages/Backstage/PreviewButton";
import { AudioIcon } from "@pages/Backstage/AudioIcons";
import { AUDIO_PROVIDERS, trackShape } from "@pages/Backstage/tracks";

// The provider's catalog, searched for the track: the administrator listens
// and picks the audio the game will play.
const AudioChoices = ({ track, provider, musicProvider, preview, onPick }) => {
  const searching = useAsyncAction();
  const [term, setTerm] = useState(`${track.title} ${track.performers[0]}`);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const id = useId();

  const search = (event) => {
    event.preventDefault();
    setError("");

    searching.run(async () => {
      try {
        const found = await musicProvider.search(term, {
          limit: musicProvider.searchPageSize,
          offset: 0,
        });
        setResults(found?.items ?? []);
      } catch {
        // Written in the dialog: a toast would sit behind it.
        setError(`${provider.name} couldn't be searched.`);
      }
    });
  };

  return (
    <>
      <form role="search" className="Backstage-search-form" onSubmit={search}>
        <label htmlFor={id} className="visually-hidden">
          Search {provider.name}
        </label>
        <input
          id={id}
          className="field"
          type="search"
          required
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <button type="submit" className={`btn ${searching.className}`}>
          Search {provider.name}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {results?.length === 0 && <p role="status">Nothing found.</p>}
      {results?.length > 0 && (
        <ul className="Backstage-results" aria-label="Audio choices">
          {results.map((result) => {
            const choice = {
              uri: result.uri,
              title: result.name,
              performers: result.artists.map(({ name }) => name),
            };
            const isValidated = track.audioIds?.[provider.id] === result.id;

            return (
              <li key={result.id} className="Backstage-result">
                <PreviewButton track={choice} preview={preview} />
                <span>
                  <strong>{choice.title}</strong>
                  <span>{choice.performers.join(", ")}</span>
                  {result.album?.name && <small>{result.album.name}</small>}
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={isValidated}
                  aria-label={`Use ${choice.title} by ${choice.performers.join(", ")}${result.album?.name ? ` from ${result.album.name}` : ""}`}
                  onClick={() => onPick(result.id)}
                >
                  {isValidated ? "Validated" : "Use this audio"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

AudioChoices.propTypes = {
  track: trackShape.isRequired,
  provider: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
  }).isRequired,
  musicProvider: PropTypes.object.isRequired,
  preview: previewShape.isRequired,
  onPick: PropTypes.func.isRequired,
};

// Mounted only while a track is edited, so its fields start from that track.
const TrackEditDialog = ({
  track,
  connectedProvider,
  musicProvider,
  preview,
  onUpdate,
  onClose,
}) => {
  const id = useId();
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    if (dialog && !dialog.open) dialog.showModal();
  }, [dialog]);

  const save = async (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const isSaved = await onUpdate(track, {
      title: data.get("title").trim(),
      performers: data
        .get("performers")
        .split("\n")
        .map((name) => name.trim())
        .filter(Boolean),
    });

    if (isSaved) dialog.close();
  };

  return (
    <dialog
      ref={setDialog}
      className="Backstage-dialog"
      aria-labelledby={`${id}-title`}
      onClose={() => {
        preview.stop();
        onClose();
      }}
    >
      <form onSubmit={save}>
        <h2 id={`${id}-title`}>Edit track</h2>
        <label htmlFor={`${id}-name`}>Title</label>
        <input
          id={`${id}-name`}
          name="title"
          className="field"
          required
          maxLength={200}
          defaultValue={track.title}
        />
        <label htmlFor={`${id}-performers`}>Performers, one per line</label>
        <textarea
          id={`${id}-performers`}
          name="performers"
          className="field"
          required
          rows={3}
          defaultValue={track.performers.join("\n")}
        />
        <button type="submit" className="btn btn-accent">
          Save
        </button>
      </form>
      <h3>Validated audio</h3>
      <p>Without one, the game searches for the title and performers.</p>
      <ul className="Backstage-audio">
        {AUDIO_PROVIDERS.map(({ id: providerId, name }) => (
          <li key={providerId}>
            <AudioIcon
              track={track}
              provider={{ id: providerId, name }}
              connectedProvider={connectedProvider}
              preview={preview}
            />
            <span>{name}</span>
            {track.audioIds?.[providerId] && (
              <button
                type="button"
                className="btn btn-ghost"
                aria-label={`Remove the ${name} audio`}
                onClick={() =>
                  onUpdate(track, { audioIds: { [providerId]: null } })
                }
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      {connectedProvider ? (
        <AudioChoices
          track={track}
          provider={AUDIO_PROVIDERS.find((p) => p.id === connectedProvider)}
          musicProvider={musicProvider}
          preview={preview}
          onPick={(audioId) =>
            onUpdate(track, { audioIds: { [connectedProvider]: audioId } })
          }
        />
      ) : (
        <p>Connect a music source to pick its audio.</p>
      )}
      <div className="Backstage-dialog-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => dialog.close()}
        >
          Close
        </button>
      </div>
    </dialog>
  );
};

TrackEditDialog.propTypes = {
  track: trackShape.isRequired,
  connectedProvider: PropTypes.string,
  musicProvider: PropTypes.object.isRequired,
  preview: previewShape.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export { TrackEditDialog };
