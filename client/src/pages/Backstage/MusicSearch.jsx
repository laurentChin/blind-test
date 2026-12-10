import React, { useId, useRef, useState } from "react";
import PropTypes from "prop-types";

import { useToast } from "@components/Toast/Toast";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { themesApi } from "@pages/Backstage/themesApi";
import { PreviewButton, previewShape } from "@pages/Backstage/PreviewButton";

const PAGE_SIZE = 20;

const sameTrack = (a, b) =>
  a.title === b.title &&
  a.year === b.year &&
  a.performers.join("\n") === b.performers.join("\n");

// The catalog doesn't always split performers right (Earth, Wind & Fire)
// nor give the original year of a song: a result can be fixed before it is
// added, and a track missing from the catalog typed in.
const TrackDialog = ({ dialogRef, track, onSubmit }) => {
  const id = useId();

  const submit = (event) => {
    event.preventDefault();
    const data = new FormData(event.target);

    onSubmit({
      title: data.get("title").trim(),
      performers: data
        .get("performers")
        .split("\n")
        .map((name) => name.trim())
        .filter(Boolean),
      year: Number(data.get("year")),
    });
    dialogRef.current.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="Backstage-dialog"
      aria-labelledby={`${id}-title`}
    >
      {/* Keyed on the track, so the fields start over from each one. */}
      <form key={JSON.stringify(track)} onSubmit={submit}>
        <h2 id={`${id}-title`}>Add a track</h2>
        <label htmlFor={`${id}-name`}>Title</label>
        <input
          id={`${id}-name`}
          name="title"
          className="field"
          required
          maxLength={200}
          defaultValue={track?.title}
        />
        <label htmlFor={`${id}-performers`}>Performers, one per line</label>
        <textarea
          id={`${id}-performers`}
          name="performers"
          className="field"
          required
          rows={3}
          defaultValue={track?.performers.join("\n")}
        />
        <label htmlFor={`${id}-year`}>Year</label>
        <input
          id={`${id}-year`}
          name="year"
          className="field"
          type="number"
          required
          min={1000}
          max={9999}
          defaultValue={track?.year ?? ""}
        />
        <div className="Backstage-dialog-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => dialogRef.current.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-accent">
            Add
          </button>
        </div>
      </form>
    </dialog>
  );
};

const trackShape = PropTypes.shape({
  title: PropTypes.string.isRequired,
  performers: PropTypes.arrayOf(PropTypes.string).isRequired,
  year: PropTypes.number,
});

TrackDialog.propTypes = {
  dialogRef: PropTypes.shape({ current: PropTypes.object }).isRequired,
  track: trackShape,
  onSubmit: PropTypes.func.isRequired,
};

const MusicSearch = ({ tracks, onAdd, preview }) => {
  const id = useId();
  const showToast = useToast();
  const searching = useAsyncAction();
  const dialogRef = useRef(null);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState(null);
  const [page, setPage] = useState(0);
  const resultsRef = useRef(null);
  const [editing, setEditing] = useState(null);

  const search = (event) => {
    event.preventDefault();

    searching.run(async () => {
      try {
        setResults(await themesApi.searchMusic(term));
        setPage(0);
      } catch (error) {
        showToast(error.message, { persistent: true });
      }
    });
  };

  // The whole search comes in one answer (see the server's itunes.js): it is
  // only cut into pages here.
  const pageCount = results ? Math.ceil(results.length / PAGE_SIZE) : 0;
  const pageResults = results?.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const goTo = (nextPage) => {
    setPage(nextPage);
    resultsRef.current?.focus();
  };

  const edit = (track) => {
    setEditing(track);
    dialogRef.current.showModal();
  };

  return (
    <section className="Backstage-search" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Add tracks</h3>
      <form role="search" className="Backstage-search-form" onSubmit={search}>
        <label htmlFor={`${id}-term`} className="visually-hidden">
          Title or performer
        </label>
        <input
          id={`${id}-term`}
          className="field"
          type="search"
          required
          placeholder="Title or performer"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <button type="submit" className={`btn ${searching.className}`}>
          Search
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => edit(null)}
        >
          Type one in
        </button>
      </form>
      {results?.length === 0 && <p role="status">Nothing found.</p>}
      {results?.length > 0 && (
        <ul
          ref={resultsRef}
          tabIndex={-1}
          className="Backstage-results"
          aria-label={`Search results ${page * PAGE_SIZE + 1} to ${
            page * PAGE_SIZE + pageResults.length
          } of ${results.length}`}
        >
          {pageResults.map((result) => {
            const isAdded = tracks.some((track) => sameTrack(track, result));
            const label = `${result.title} by ${result.performers.join(", ")} (${result.year ?? "unknown year"})`;

            return (
              <li
                key={`${result.title}-${result.performers}-${result.year}`}
                className="Backstage-result"
              >
                {result.artwork && (
                  <img src={result.artwork} alt="" loading="lazy" />
                )}
                <span>
                  <strong>{result.title}</strong>
                  <span>
                    {result.performers.join(", ")} · {result.year ?? "?"}
                  </span>
                  {result.album && <small>{result.album}</small>}
                </span>
                <span className="Backstage-result-actions">
                  <PreviewButton track={result} preview={preview} />
                  <button
                    type="button"
                    className="btn btn-accent"
                    disabled={isAdded || !result.year}
                    aria-label={`Add ${label}`}
                    onClick={() => onAdd(result)}
                  >
                    {isAdded ? "Added" : "Add"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`Edit then add ${label}`}
                    onClick={() => edit(result)}
                  >
                    Edit…
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {pageCount > 1 && (
        <nav className="Backstage-results-pages" aria-label="Pages of results">
          <button
            type="button"
            className="btn"
            disabled={page === 0}
            onClick={() => goTo(page - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            Page {page + 1} of {pageCount} ({results.length} results)
          </span>
          <button
            type="button"
            className="btn"
            disabled={page === pageCount - 1}
            onClick={() => goTo(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
      <TrackDialog dialogRef={dialogRef} track={editing} onSubmit={onAdd} />
    </section>
  );
};

MusicSearch.propTypes = {
  tracks: PropTypes.arrayOf(trackShape).isRequired,
  onAdd: PropTypes.func.isRequired,
  preview: previewShape.isRequired,
};

export { MusicSearch };
