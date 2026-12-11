import React, { useState } from "react";
import PropTypes from "prop-types";

import { NameAndAvatar } from "@components/NameAndAvatar/NameAndAvatar";
import { useMusicProvider } from "@contexts/MusicProvider";
import {
  DEFAULT_TIMER_SECONDS,
  DEFAULT_COOLDOWN_SECONDS,
} from "@components/ChallengeTimerConfig/ChallengeTimerConfig";
import {
  DEFAULT_ALMOST_POINTS,
  DEFAULT_FULL_POINTS,
} from "@components/AnswerScoreConfig/AnswerScoreConfig";
import { ThemeStep } from "@pages/EverybodyPlays/ThemeStep";
import { buildPlaylist } from "@pages/EverybodyPlays/buildPlaylist";

// A game is created with these settings, which the waiting room can change.
const DEFAULT_SETTINGS = {
  totalTracks: 10,
  timerSeconds: DEFAULT_TIMER_SECONDS,
  cooldownSeconds: DEFAULT_COOLDOWN_SECONDS,
  almostPoints: DEFAULT_ALMOST_POINTS,
  fullPoints: DEFAULT_FULL_POINTS,
};

// The steps before the waiting room: name and avatar, then the theme.
const ConfigureEverybodyPlaysSession = ({ sessionUuid, socket, onLaunch }) => {
  const musicProvider = useMusicProvider();
  const [step, setStep] = useState("identity");
  const [creatorName, setCreatorName] = useState("");
  const [creatorAvatar, setCreatorAvatar] = useState();
  const [nameError, setNameError] = useState("");
  const [avatarMessage, setAvatarMessage] = useState("");

  const createGame = async (choice) => {
    socket.emit("createSession", {
      sessionUuid,
      mode: "everybodyPlays",
      ...DEFAULT_SETTINGS,
    });

    const { tracks, theme } = await buildPlaylist(
      musicProvider,
      choice,
      DEFAULT_SETTINGS.totalTracks,
    );

    onLaunch({
      name: creatorName.trim(),
      avatar: creatorAvatar,
      tracks,
      theme,
      settings: DEFAULT_SETTINGS,
    });
  };

  const validateIdentity = () => {
    const missingName = !creatorName.trim();

    setNameError(missingName ? "Choisis un nom pour continuer" : "");
    setAvatarMessage(creatorAvatar ? "" : "Choisis un avatar pour continuer.");

    if (!missingName && creatorAvatar) {
      setStep("theme");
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
          setAvatarMessage("");
          setCreatorAvatar(value);
        }}
        message={avatarMessage}
        onDismissMessage={() => setAvatarMessage("")}
        submitLabel="Suivant"
        submitTestId="identity-next-btn"
        onSubmit={validateIdentity}
      />
    );
  }

  return (
    <ThemeStep
      submitLabel="Créer la partie"
      busyLabel="Création…"
      onSubmit={createGame}
    />
  );
};

ConfigureEverybodyPlaysSession.propTypes = {
  sessionUuid: PropTypes.string.isRequired,
  socket: PropTypes.shape({
    emit: PropTypes.func.isRequired,
  }).isRequired,
  onLaunch: PropTypes.func.isRequired,
};

export { ConfigureEverybodyPlaysSession, DEFAULT_SETTINGS };
