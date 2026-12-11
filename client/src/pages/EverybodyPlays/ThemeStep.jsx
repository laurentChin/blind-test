import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";

import { SetupStep } from "@components/SetupStep/SetupStep";
import { ThemePicker } from "@pages/EverybodyPlays/ThemePicker";
import { listThemes } from "@helpers/themesCatalog";

import "@pages/EverybodyPlays/ThemeStep.css";

/**
 * The theme screen: a managed theme or the player's own words. `onSubmit` is
 * given the choice and may reject with a message, shown above the button.
 */
const ThemeStep = ({ initialTheme, submitLabel, busyLabel, onSubmit }) => {
  const [themes, setThemes] = useState(null);
  const [themeId, setThemeId] = useState(initialTheme?.themeId ?? null);
  const [customTheme, setCustomTheme] = useState(
    initialTheme?.customTheme ?? "",
  );
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;

    listThemes()
      .then((list) => isMounted && setThemes(list))
      // One's own theme can still be typed.
      .catch(() => isMounted && setThemes([]));

    return () => {
      isMounted = false;
    };
  }, []);

  // Picking a theme and typing one's own are two ways to fill the same slot:
  // touching one clears the other.
  const toggleTheme = (id) => {
    setError("");
    setThemeId((current) => (current === id ? null : id));
    setCustomTheme("");
  };

  const changeCustomTheme = (value) => {
    setError("");
    setCustomTheme(value);
    setThemeId(null);
  };

  const submit = async () => {
    if (!themeId && !customTheme.trim()) {
      setError("Choisis un thème ou génère le tien pour continuer.");
      return;
    }

    setError("");
    setIsBusy(true);

    try {
      await onSubmit({ themeId, customTheme });
    } catch (submitError) {
      setError(submitError.message);
      setIsBusy(false);
    }
  };

  return (
    <SetupStep
      className="theme-step"
      submitLabel={isBusy ? busyLabel : submitLabel}
      submitTestId="create-game-btn"
      busy={isBusy}
      error={error}
      onSubmit={submit}
    >
      <h1 className="setup-step-title theme-step-title">Choisis un thème</h1>
      <ThemePicker
        themes={themes}
        selectedId={themeId}
        onToggle={toggleTheme}
        customTheme={customTheme}
        onCustomThemeChange={changeCustomTheme}
      />
    </SetupStep>
  );
};

ThemeStep.propTypes = {
  initialTheme: PropTypes.shape({
    themeId: PropTypes.string,
    customTheme: PropTypes.string,
  }),
  submitLabel: PropTypes.string.isRequired,
  busyLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export { ThemeStep };
