import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useToast } from "@components/Toast/Toast";
import { themesApi } from "@pages/Backstage/themesApi";
import ImageTheme from "@design-system/ImageTheme/ImageTheme";
import { illustrationOf } from "@pages/Backstage/IllustrationPicker";

const Themes = () => {
  const showToast = useToast();
  const [themes, setThemes] = useState(null);

  const load = useCallback(async () => {
    try {
      setThemes(await themesApi.list());
    } catch (error) {
      showToast(error.message, { persistent: true });
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="Backstage-themes" aria-labelledby="themes-title">
      <header className="Backstage-section-header">
        <h2 id="themes-title">Themes</h2>
        <Link className="btn btn-accent" to="/backstage/themes/new">
          New theme
        </Link>
      </header>
      {themes === null && <p role="status">Loading themes…</p>}
      {themes?.length === 0 && <p>No theme yet.</p>}
      {themes?.length > 0 && (
        <ul className="Backstage-theme-grid">
          {themes.map((theme) => (
            <li key={theme.id}>
              <Link
                className="Backstage-theme-card"
                to={`/backstage/themes/${theme.id}`}
              >
                <ImageTheme theme={illustrationOf(theme.illustration)} />
                <strong>{theme.name}</strong>
                <span>
                  {theme.trackCount} track{theme.trackCount === 1 ? "" : "s"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export { Themes };
