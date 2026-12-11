import React, { useEffect, useId, useState } from "react";
import PropTypes from "prop-types";

import { NameAndAvatar } from "@components/NameAndAvatar/NameAndAvatar";
import { useMusicProvider } from "@contexts/MusicProvider";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { MIN_TRACKS } from "@pages/Master/ConfigureSession";
import {
  ChallengeTimerConfig,
  DEFAULT_TIMER_SECONDS,
  DEFAULT_COOLDOWN_SECONDS,
} from "@components/ChallengeTimerConfig/ChallengeTimerConfig";
import {
  AnswerScoreConfig,
  DEFAULT_ALMOST_POINTS,
  DEFAULT_FULL_POINTS,
} from "@components/AnswerScoreConfig/AnswerScoreConfig";
import {
  buildCustomTheme,
  buildManagedTheme,
} from "@pages/EverybodyPlays/themes";
import { ThemePicker } from "@pages/EverybodyPlays/ThemePicker";
import { getTheme, listThemes } from "@helpers/themesCatalog";
import { generateThemePlaylist } from "@pages/EverybodyPlays/playlistGenerator";

import "@pages/EverybodyPlays/ConfigureEverybodyPlaysSession.css";

const MAX_TRACKS = 60;
const TRACK_COUNT_PRESETS = [10, 20, 40];

const ConfigureEverybodyPlaysSession = ({ sessionUuid, socket, onLaunch }) => {
  const musicProvider = useMusicProvider();
  const customTrackCountInputId = useId();

  // Name and avatar have a screen of their own, before the game's settings.
  const [step, setStep] = useState("identity");
  const [creatorName, setCreatorName] = useState("");
  const [creatorAvatar, setCreatorAvatar] = useState();
  const [nameError, setNameError] = useState("");
  const [avatarError, setAvatarError] = useState("");

  // null until the themes managed in the backstage are loaded.
  const [themes, setThemes] = useState(null);
  const [themeId, setThemeId] = useState(null);
  const [customTheme, setCustomTheme] = useState("");
  const [trackCount, setTrackCount] = useState(TRACK_COUNT_PRESETS[0]);
  const [isCustomCount, setIsCustomCount] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(DEFAULT_TIMER_SECONDS);
  const [cooldownSeconds, setCooldownSeconds] = useState(DEFAULT_COOLDOWN_SECONDS);
  const [almostPoints, setAlmostPoints] = useState(DEFAULT_ALMOST_POINTS);
  const [fullPoints, setFullPoints] = useState(DEFAULT_FULL_POINTS);

  const [error, setError] = useState("");
  const { run, className: loadingClassName } = useAsyncAction();

  useEffect(() => {
    // The player's own theme still works without them.
    listThemes()
      .then(setThemes)
      .catch(() => setThemes([]));
  }, []);

  // Picking a theme and typing one's own are two ways to fill the same slot:
  // touching one clears the other.
  const toggleTheme = (id) => {
    setThemeId((current) => (current === id ? null : id));
    setCustomTheme("");
  };

  const changeCustomTheme = (value) => {
    setCustomTheme(value);
    setThemeId(null);
  };

  const ownTheme = buildCustomTheme(customTheme);

  const isThemeValid = !!themeId || !!ownTheme;
  const isTrackCountValid = trackCount >= MIN_TRACKS && trackCount <= MAX_TRACKS;
  const isReadyToLaunch = isThemeValid && isTrackCountValid;

  const generateAndLaunch = () =>
    run(async () => {
      setError("");

      socket.emit("createSession", {
        sessionUuid,
        mode: "everybodyPlays",
        timerSeconds,
        cooldownSeconds,
        almostPoints,
        fullPoints,
        totalTracks: trackCount,
      });

      let selected;
      try {
          // The tracks of a theme are only fetched once it is played.
        const theme = themeId
          ? buildManagedTheme(await getTheme(themeId))
          : ownTheme;

        selected = await generateThemePlaylist(
          musicProvider,
          theme,
          trackCount
        );
      } catch (generationError) {
        // Spotify's Development Mode quota (see contexts/Spotify.js) — the
        // only failure worth a dedicated message: retrying right away can't
        // work, unlike a theme that's simply too narrow.
        setError(
          generationError.reason === "QUOTA_EXCEEDED"
            ? "The music provider's request quota is exhausted — wait a moment before trying again."
            : "The playlist couldn't be generated — try again."
        );
        return;
      }

      if (selected.length < trackCount) {
        setError(
          "Not enough tracks found for this theme — try another theme or a lower track count."
        );
        return;
      }

      onLaunch({
        name: creatorName.trim(),
        avatar: creatorAvatar,
        tracks: selected,
      });
    });

  const validateIdentity = () => {
    if (!creatorName.trim()) {
      setNameError("Choisis un nom pour continuer");
    } else if (!creatorAvatar) {
      setAvatarError("Choisis un avatar pour continuer.");
    } else {
      setStep("settings");
    }
  };

  if (step === "identity") {
    return (
      <NameAndAvatar
        name={creatorName}
        onNameChange={(value) => {
          setNameError("");
          setCreatorName(value);
        }}
        nameError={nameError}
        avatar={creatorAvatar}
        onAvatarChange={(value) => {
          setAvatarError("");
          setCreatorAvatar(value);
        }}
        message={avatarError}
        onDismissMessage={() => setAvatarError("")}
        submitLabel="Suivant"
        submitTestId="identity-next-btn"
        onSubmit={validateIdentity}
      />
    );
  }

  return (
    <div className="ConfigureEverybodyPlaysSession">
      <h1>Everybody plays</h1>
      <section className="config-step">
        <h2>1. Choisis un thème</h2>
        <p className="config-step-hint">
          The songs are picked for you — you won't see the list.
        </p>
        <ThemePicker
          themes={themes}
          selectedId={themeId}
          onToggle={toggleTheme}
          customTheme={customTheme}
          onCustomThemeChange={changeCustomTheme}
        />
      </section>

      <section className="config-step" inert={!isThemeValid}>
        <h2>2. How many tracks?</h2>
        <div className="track-count-grid">
          {TRACK_COUNT_PRESETS.map((count) => (
            <button
              key={count}
              type="button"
              data-testid={`select-count-${count}-btn`}
              className="btn track-count-tile"
              aria-pressed={!isCustomCount && trackCount === count}
              onClick={() => {
                setIsCustomCount(false);
                setTrackCount(count);
              }}
            >
              {count}
            </button>
          ))}
          <button
            type="button"
            data-testid="select-count-custom-btn"
            className="btn track-count-tile"
            aria-pressed={isCustomCount}
            onClick={() => setIsCustomCount(true)}
          >
            Custom
          </button>
        </div>
        {isCustomCount && (
          <div className="custom-track-count">
            <label htmlFor={customTrackCountInputId}>
              Number of tracks ({MIN_TRACKS}-{MAX_TRACKS})
            </label>
            <input
              id={customTrackCountInputId}
              className="field"
              type="number"
              min={MIN_TRACKS}
              max={MAX_TRACKS}
              value={trackCount}
              onChange={({ currentTarget }) =>
                setTrackCount(parseInt(currentTarget.value, 10) || 0)
              }
            />
          </div>
        )}
      </section>

      <section className="config-step" inert={!isThemeValid}>
        <h2>3. Timer settings</h2>
        <ChallengeTimerConfig
          timerSeconds={timerSeconds}
          cooldownSeconds={cooldownSeconds}
          onChange={({ timerSeconds, cooldownSeconds }) => {
            setTimerSeconds(timerSeconds);
            setCooldownSeconds(cooldownSeconds);
          }}
        />
      </section>

      <section className="config-step" inert={!isThemeValid}>
        <h2>4. Scoring</h2>
        <AnswerScoreConfig
          almostPoints={almostPoints}
          fullPoints={fullPoints}
          onChange={({ almostPoints, fullPoints }) => {
            setAlmostPoints(almostPoints);
            setFullPoints(fullPoints);
          }}
        />
      </section>

      {error && <p className="generation-error">{error}</p>}

      {isReadyToLaunch && (
        <button
          type="button"
          data-testid="generate-and-launch-btn"
          className={`btn btn-positive launch-button ${loadingClassName}`.trim()}
          onClick={generateAndLaunch}
        >
          Generate & launch
        </button>
      )}
    </div>
  );
};

ConfigureEverybodyPlaysSession.propTypes = {
  sessionUuid: PropTypes.string.isRequired,
  socket: PropTypes.shape({
    emit: PropTypes.func.isRequired,
  }).isRequired,
  onLaunch: PropTypes.func.isRequired,
};

export { ConfigureEverybodyPlaysSession };
