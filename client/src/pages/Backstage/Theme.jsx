import React, { useCallback, useEffect, useId, useState } from "react";
import PropTypes from "prop-types";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useToast } from "@components/Toast/Toast";
import { useConfirmAction } from "@/hooks/useConfirmAction";
import { themesApi } from "@pages/Backstage/themesApi";
import Icon from "@design-system/Icon/Icon";
import ImageTheme from "@design-system/ImageTheme/ImageTheme";
import {
  IllustrationPicker,
  illustrationOf,
} from "@pages/Backstage/IllustrationPicker";
import { MusicSearch } from "@pages/Backstage/MusicSearch";

const formatDate = (value) => new Date(value).toLocaleString();

const DeleteThemeButton = ({ name, onDelete }) => {
  const confirm = useConfirmAction();

  return (
    <button
      type="button"
      className={`btn btn-danger ${
        confirm.isArmed ? "btn-confirm is-armed" : ""
      }`}
      aria-label={`${confirm.isArmed ? "Confirm deleting" : "Delete"} ${name}`}
      onClick={() => confirm.run(onDelete)}
    >
      {confirm.isArmed ? "Confirm?" : "Delete"}
    </button>
  );
};

DeleteThemeButton.propTypes = {
  name: PropTypes.string.isRequired,
  onDelete: PropTypes.func.isRequired,
};

const trackShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  performers: PropTypes.arrayOf(PropTypes.string).isRequired,
  year: PropTypes.number.isRequired,
});

const themeShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  illustration: PropTypes.string,
  locked: PropTypes.bool,
  highlighted: PropTypes.bool,
  authorEmail: PropTypes.string,
  createdAt: PropTypes.string,
  updatedAt: PropTypes.string,
});

// The same form creates a theme and edits it. Deleting only makes sense
// once there is something saved to delete.
const ThemeForm = ({ theme, onSave, onDelete }) => {
  const id = useId();
  const [name, setName] = useState(theme.name);
  const [illustration, setIllustration] = useState(
    illustrationOf(theme.illustration),
  );

  const [locked, setLocked] = useState(Boolean(theme.locked));
  const [highlighted, setHighlighted] = useState(Boolean(theme.highlighted));

  useEffect(() => {
    setLocked(Boolean(theme.locked));
    setHighlighted(Boolean(theme.highlighted));
  }, [theme.locked, theme.highlighted]);

  useEffect(() => {
    setName(theme.name);
    setIllustration(illustrationOf(theme.illustration));
  }, [theme.name, theme.illustration]);

  const save = (event) => {
    event.preventDefault();
    onSave({ name, illustration, locked, highlighted });
  };

  return (
    <form className="Backstage-theme-details" onSubmit={save}>
      <ImageTheme theme={illustration} size="2xl" />
      <div className="Backstage-theme-fields">
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          className="field"
          required
          maxLength={200}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <IllustrationPicker value={illustration} onChange={setIllustration} />
        <label className="Backstage-theme-flag">
          <input
            type="checkbox"
            checked={locked}
            onChange={(event) => setLocked(event.target.checked)}
          />
          Locked: only play the tracks of this theme
        </label>
        <label className="Backstage-theme-flag">
          <input
            type="checkbox"
            checked={highlighted}
            onChange={(event) => setHighlighted(event.target.checked)}
          />
          Highlighted: show in “Thèmes à la une”
        </label>
        {theme.createdAt && (
          <dl className="Backstage-theme-meta">
            <dt>Author</dt>
            <dd>{theme.authorEmail}</dd>
            <dt>Created</dt>
            <dd>
              <time dateTime={theme.createdAt}>
                {formatDate(theme.createdAt)}
              </time>
            </dd>
            <dt>Modified</dt>
            <dd>
              <time dateTime={theme.updatedAt}>
                {formatDate(theme.updatedAt)}
              </time>
            </dd>
          </dl>
        )}
        <div className="Backstage-form-actions">
          <button type="submit" className="btn btn-accent">
            Save
          </button>
          {onDelete && (
            <DeleteThemeButton name={theme.name} onDelete={onDelete} />
          )}
        </div>
      </div>
    </form>
  );
};

ThemeForm.propTypes = {
  theme: themeShape.isRequired,
  onSave: PropTypes.func.isRequired,
  onDelete: PropTypes.func,
};

const Tracks = ({ tracks, onRemove }) => (
  <section className="Backstage-tracks" aria-labelledby="tracks-title">
    <h3 id="tracks-title">Tracks ({tracks.length})</h3>
    {tracks.length === 0 ? (
      <p>No track yet: search the catalog below to add some.</p>
    ) : (
      <ol>
        {tracks.map((track) => (
          <li key={track.id} className="Backstage-track">
            <span>
              <strong>{track.title}</strong>
              <span>
                {track.performers.join(", ")} · {track.year}
              </span>
            </span>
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
  onRemove: PropTypes.func.isRequired,
};

const NEW_THEME = { name: "", tracks: [] };

// At /backstage/themes/new until it is saved, then at its own address.
const Theme = () => {
  const { id } = useParams();
  const isNew = id === undefined;
  const navigate = useNavigate();
  const showToast = useToast();
  const [theme, setTheme] = useState(isNew ? NEW_THEME : null);

  const report = useCallback(
    (error) => showToast(error.message, { persistent: true }),
    [showToast],
  );

  const load = useCallback(async () => {
    try {
      setTheme(await themesApi.get(id));
    } catch (error) {
      report(error);
    }
  }, [id, report]);

  useEffect(() => {
    if (isNew) {
      setTheme(NEW_THEME);
    } else {
      load();
    }
  }, [isNew, load]);

  const attempt = async (action, message) => {
    try {
      await action();
      if (message) {
        showToast(message);
      }
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  };

  if (!theme) {
    return <p role="status">Loading theme…</p>;
  }

  const save = (changes) =>
    attempt(async () => {
      if (isNew) {
        const created = await themesApi.create(changes);
        navigate(`/backstage/themes/${created.id}`, { replace: true });
      } else {
        setTheme(await themesApi.update(id, changes));
      }
    }, "Theme saved");

  const remove = async () => {
    if (await attempt(() => themesApi.remove(id), `${theme.name} deleted`)) {
      navigate("/backstage/themes");
    }
  };

  const addTrack = (track) =>
    attempt(async () => {
      await themesApi.addTrack(id, track);
      await load();
    }, `${track.title} added`);

  const removeTrack = (track) =>
    attempt(async () => {
      await themesApi.removeTrack(id, track.id);
      await load();
    });

  return (
    <article className="Backstage-theme" aria-labelledby="theme-title">
      <header className="Backstage-section-header Backstage-theme-header">
        <Link className="btn btn-ghost Backstage-back" to="/backstage/themes">
          <Icon name="chevron-left" />
          All themes
        </Link>
        <h2 id="theme-title">{isNew ? "New theme" : theme.name}</h2>
      </header>
      <ThemeForm
        theme={theme}
        onSave={save}
        onDelete={isNew ? undefined : remove}
      />
      {!isNew && (
        <>
          <Tracks tracks={theme.tracks} onRemove={removeTrack} />
          <MusicSearch tracks={theme.tracks} onAdd={addTrack} />
        </>
      )}
    </article>
  );
};

export { Theme };
