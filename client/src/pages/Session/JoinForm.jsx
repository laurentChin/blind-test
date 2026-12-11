import React, { useEffect, useId, useState } from "react";
import { useParams } from "react-router-dom";
import PropTypes from "prop-types";

import { NameAndAvatar } from "@components/NameAndAvatar/NameAndAvatar";
import AvatarImage, {
  AVATAR_IDS,
} from "@design-system/AvatarImage/AvatarImage";

import "@pages/Session/JoinForm.css";

const AVATAR_TAKEN =
  "Cet avatar vient d'être pris par un autre joueur. Choisis-en un autre.";

const JoinForm = ({ socket, onJoin, onSessionUnavailable, sessionUuid }) => {
  const { uuid } = useParams();
  const [name, setName] = useState("");
  const [challengers, setChallengers] = useState([]);
  // null until the server has told which avatars are taken.
  const [takenAvatars, setTakenAvatars] = useState(null);
  const [avatar, setAvatar] = useState();
  const [nameError, setNameError] = useState("");
  const [teamUuid, setTeamUuid] = useState("-");
  const [joinMode, setJoinMode] = useState("solo");
  const [joinError, setJoinError] = useState("");
  const teamInputId = useId();
  const joinModeName = useId();

  socket.on("challengersUpdate", setChallengers);

  useEffect(() => {
    const onTakenAvatars = (taken) => setTakenAvatars(taken);

    socket.on("takenAvatarsUpdate", onTakenAvatars);

    return () => socket.off("takenAvatarsUpdate", onTakenAvatars);
  }, [socket]);

  // Someone else was quicker: the player is told, and chooses again.
  useEffect(() => {
    if (avatar && takenAvatars?.includes(avatar)) {
      setAvatar(null);
      setJoinError(AVATAR_TAKEN);
    }
  }, [avatar, takenAvatars]);

  useEffect(() => {
    socket.emit("joinWaitingRoom", uuid, (response) => {
      if (response.sessionExists === false) {
        onSessionUnavailable("lost");
        return;
      }

      setChallengers(response.challengers);
      setTakenAvatars(response.takenAvatars);
    });
  }, [sessionUuid]);

  // Unsubscribed on unmount (unlike the listeners above): the socket outlives
  // this page, and a stale listener would send the user home from wherever
  // they navigated to next.
  useEffect(() => {
    const onSessionClosed = () => onSessionUnavailable("closed");

    socket.on("sessionClosedByMaster", onSessionClosed);

    return () => socket.off("sessionClosedByMaster", onSessionClosed);
  }, [socket, onSessionUnavailable]);

  useEffect(() => {
    if (challengers.length === 0 && joinMode === "team") {
      setJoinMode("solo");
      setTeamUuid("-");
    }
  }, [challengers, joinMode]);

  const joinSession = () =>
    socket.emit(
      "join",
      {
        sessionUuid: uuid,
        player: {
          name: teamUuid !== "-" ? "" : name.trim(),
          avatar: teamUuid !== "-" ? undefined : avatar,
          teamUuid: teamUuid !== "-" ? teamUuid : "",
        },
      },
      (response) => {
        if (response.error === "sessionNotFound") {
          onSessionUnavailable("lost");
          return;
        }

        if (response.error) {
          setJoinError(AVATAR_TAKEN);
          setAvatar(null);
          setTakenAvatars(response.takenAvatars);
          return;
        }

        const { player } = response;
        sessionStorage.setItem("player", JSON.stringify(player));
        sessionStorage.setItem("sessionUuid", response.sessionUuid);
        sessionStorage.setItem("mode", response.mode || "classic");
        sessionStorage.setItem(
          "timerSeconds",
          response.challengeTimerSeconds || 5
        );
        sessionStorage.setItem(
          "cooldownSeconds",
          response.challengeCooldownSeconds ?? 2
        );
        sessionStorage.setItem("almostPoints", response.almostPoints ?? 0.5);
        sessionStorage.setItem("fullPoints", response.fullPoints ?? 1);
        onJoin(response);
      }
    );

  const submit = () => {
    if (joinMode === "team") {
      if (teamUuid !== "-") joinSession();
    } else if (!name.trim()) {
      setNameError("Choisis un nom pour continuer");
    } else if (!avatar) {
      setJoinError("Choisis un avatar pour continuer.");
    } else {
      joinSession();
    }
  };

  const selectMode = (mode) => {
    setJoinMode(mode);
    setTeamUuid("-");
    setJoinError("");
  };

  const isFull = takenAvatars?.length >= AVATAR_IDS.length;

  return (
    <div className="Join-Session-Form">
      <NameAndAvatar
        name={name}
        onNameChange={(value) => {
          setNameError("");
          setName(value);
        }}
        nameError={nameError}
        avatar={avatar}
        onAvatarChange={(value) => {
          setJoinError("");
          setAvatar(value);
        }}
        takenAvatars={takenAvatars}
        message={
          joinError ||
          (isFull ? "Tous les avatars sont pris : rejoins une équipe." : "")
        }
        onDismissMessage={() => setJoinError("")}
        submitLabel="Rejoindre"
        submitTestId="join-session-btn"
        onSubmit={submit}
        header={
          <fieldset className="join-mode-picker">
            <legend className="visually-hidden">
              Comment veux-tu jouer ?
            </legend>
            <label className="join-mode-option">
              <input
                type="radio"
                name={joinModeName}
                value="solo"
                checked={joinMode === "solo"}
                onChange={() => selectMode("solo")}
              />
              Jouer en solo
            </label>
            <label className="join-mode-option">
              <input
                type="radio"
                name={joinModeName}
                value="team"
                checked={joinMode === "team"}
                disabled={challengers.length === 0}
                onChange={() => selectMode("team")}
              />
              Rejoindre une équipe
            </label>
          </fieldset>
        }
        extra={
          challengers.length > 0 && (
            <div className="joined-players">
              <h2 className="visually-hidden">Joueurs déjà présents</h2>
              <ul className="joined-players-list">
                {challengers.map((challenger) => (
                  <li key={challenger.uuid}>
                    <span className="joined-player-avatar">
                      <AvatarImage image={challenger.avatar} />
                    </span>
                    <span>{challenger.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        }
      >
        {joinMode === "team" ? (
          <div className="join-team">
            <label htmlFor={teamInputId}>Équipe</label>
            <select
              id={teamInputId}
              value={teamUuid}
              onChange={({ target: { value } }) => setTeamUuid(value)}
            >
              <option value="-">-</option>
              {challengers.map((challenger) => (
                <option key={challenger.uuid} value={challenger.uuid}>
                  {challenger.name}
                </option>
              ))}
            </select>
          </div>
        ) : undefined}
      </NameAndAvatar>
    </div>
  );
};

JoinForm.propTypes = {
  sessionUuid: PropTypes.string.isRequired,
  onJoin: PropTypes.func.isRequired,
  onSessionUnavailable: PropTypes.func.isRequired,
  socket: PropTypes.shape({
    emit: PropTypes.func.isRequired,
    on: PropTypes.func.isRequired,
    off: PropTypes.func.isRequired,
  }),
};

export { JoinForm };
