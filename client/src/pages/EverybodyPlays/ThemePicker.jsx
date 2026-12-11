import React, { useId, useState } from "react";
import PropTypes from "prop-types";

import CardThemeSelection from "@design-system/CardThemeSelection/CardThemeSelection";
import CardThemeSelectionSeeMore from "@design-system/CardThemeSelectionSeeMore/CardThemeSelectionSeeMore";
import FormField from "@design-system/FormField/FormField";
import ImageTheme, {
  illustrationOf,
} from "@design-system/ImageTheme/ImageTheme";

import "@pages/EverybodyPlays/ThemePicker.css";

const FEATURED_COUNT = 9;

// The highlighted themes, or the first ones when none is.
const featuredOf = (themes) => {
  const highlighted = themes.filter((theme) => theme.highlighted);

  return (highlighted.length ? highlighted : themes).slice(0, FEATURED_COUNT);
};

/**
 * The choice of a theme (mockup of #147): the featured ones, the others behind
 * "Voir plus", or the player's own words. `themes` is null while loading.
 */
const ThemePicker = ({
  themes,
  selectedId,
  onToggle,
  customTheme,
  onCustomThemeChange,
}) => {
  const [showAll, setShowAll] = useState(false);
  const titleId = useId();

  const featured = featuredOf(themes ?? []);
  const others = (themes ?? []).filter((theme) => !featured.includes(theme));
  const shown = showAll ? [...featured, ...others] : featured;

  return (
    <div className="ThemePicker">
      <div className="theme-picker-featured">
        <h2 id={titleId}>Thèmes à la une</h2>
        {themes === null && <p role="status">Chargement des thèmes…</p>}
        {themes?.length === 0 && <p>Aucun thème disponible pour le moment.</p>}
        {shown.length > 0 && (
          <ul className="theme-picker-grid" aria-labelledby={titleId}>
            {shown.map((theme) => (
              <li
                key={theme.id}
                data-revealed={!featured.includes(theme) || undefined}
              >
                <CardThemeSelection
                  data-testid={`select-theme-${theme.id}-btn`}
                  theme={illustrationOf(theme.illustration)}
                  title={theme.name}
                  selected={theme.id === selectedId}
                  onClick={() => onToggle(theme.id)}
                />
              </li>
            ))}
            {others.length > 0 && (
              <li>
                <CardThemeSelectionSeeMore
                  title={showAll ? "Voir moins" : "Voir plus"}
                  aria-expanded={showAll}
                  onClick={() => setShowAll(!showAll)}
                />
              </li>
            )}
          </ul>
        )}
        <span className="theme-picker-separator">ou</span>
      </div>
      <div className="theme-picker-custom">
        <ImageTheme theme="default" size="90" />
        <FormField
          className="theme-picker-custom-field"
          tone="onLight"
          label="Génère ton propre thème"
          data-testid="custom-theme-input"
          placeholder="Ex : Daniel Balavoine"
          value={customTheme}
          onChange={({ currentTarget }) =>
            onCustomThemeChange(currentTarget.value)
          }
        />
      </div>
    </div>
  );
};

ThemePicker.propTypes = {
  themes: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      illustration: PropTypes.string,
      highlighted: PropTypes.bool,
    }),
  ),
  selectedId: PropTypes.string,
  onToggle: PropTypes.func.isRequired,
  customTheme: PropTypes.string.isRequired,
  onCustomThemeChange: PropTypes.func.isRequired,
};

export { ThemePicker, FEATURED_COUNT };
