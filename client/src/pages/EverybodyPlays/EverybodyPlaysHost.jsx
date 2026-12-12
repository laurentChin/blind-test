import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { v4 } from "uuid";
import io from "socket.io-client";
import { Navigate, useNavigate } from "react-router-dom";
import { FaPlay, FaPause } from "react-icons/fa";
import {
  MdSkipNext,
  MdSettings,
  MdExpandMore,
  MdExpandLess,
} from "react-icons/md";

import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";
import { useProviderAuth } from "@/hooks/useProviderAuth";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useConfirmAction } from "@/hooks/useConfirmAction";
import { useCancellableGame, useTopBarAction } from "@contexts/TopBarAction";
import { ConfigureEverybodyPlaysSession } from "@pages/EverybodyPlays/ConfigureEverybodyPlaysSession";
import { ThemeStep } from "@pages/EverybodyPlays/ThemeStep";
import { WaitingRoom } from "@pages/EverybodyPlays/WaitingRoom";
import { SettingsHint } from "@pages/EverybodyPlays/SettingsHint";
import { SettingsPanel } from "@pages/EverybodyPlays/SettingsPanel";
import { buildPlaylist } from "@pages/EverybodyPlays/buildPlaylist";
import { JoinCode } from "@components/JoinCode/JoinCode";
import { Play } from "@pages/Session/Play";
import { useToast } from "@components/Toast/Toast";

import "@pages/EverybodyPlays/EverybodyPlaysHost.css";

// Rsbuild inlines NODE_ENV at build time, so in production this is a plain
// `null` and the dynamic import below is dropped from the bundle entirely.
const TrackListDebug =
  process.env.NODE_ENV === "production"
    ? null
    : lazy(() =>
        import("@components/TrackListDebug/TrackListDebug").then(
          ({ TrackListDebug }) => ({ default: TrackListDebug }),
        ),
      );

// A theme's track is announced under its backstage names; the player only
// knows the provider's. Spotify can play another release of the track asked
// for, which it then names in linked_from.
function withThemeNames(playing, tracks) {
  const own = tracks.find(
    ({ track }) =>
      track.fromTheme &&
      [playing.uri, playing.linked_from?.uri].includes(track.uri),
  )?.track;

  return own ? { ...playing, name: own.name, artists: own.artists } : playing;
}

const SESSION_UUID = v4();
const HOST_CONTROLS_ID = "host-controls-panel";

let socket = io(process.env.REACT_APP_SOCKET_URI);

const EverybodyPlaysHost = () => {
  const navigate = useNavigate();
  const provider = getSelectedProvider();
  const musicProvider = useMusicProvider();
  const showToast = useToast();
  const isAuthenticated = useProviderAuth(provider, musicProvider);

  const [identity, setIdentity] = useState(null);
  // Picked candidates from playlistGenerator ({ track, weight, editorial }),
  // kept whole rather than as bare uris for the dev-only TrackListDebug.
  const [selectedTracks, setSelectedTracks] = useState([]);
  const tracksRef = useRef([]);
  tracksRef.current = selectedTracks;
  const [theme, setTheme] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChangingTheme, setIsChangingTheme] = useState(false);
  // Shown once per game, as the waiting room opens.
  const [isHintSeen, setIsHintSeen] = useState(false);
  const [startError, setStartError] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [selfPlayer, setSelfPlayer] = useState(null);
  const [challengers, setChallengers] = useState([]);
  const [challengeTimerSeconds, setChallengeTimerSeconds] = useState();
  const [challengeCooldownSeconds, setChallengeCooldownSeconds] = useState();
  const [almostPoints, setAlmostPoints] = useState();
  const [fullPoints, setFullPoints] = useState();
  const [totalTracks, setTotalTracks] = useState();
  const [playedCount, setPlayedCount] = useState();
  const [deviceId, setDeviceId] = useState("");
  const [hasSessionStart, setHasSessionStart] = useState(false);
  // setPlayerStateChangeCb below is registered as soon as identity is set —
  // i.e. as soon as the config screen launches, well before "Start the
  // session" is clicked — so a stray player_state_changed the SDK fires
  // during that idle wait (Spotify's SDK is known to fire one right after
  // connect(), sometimes with a null state) must not be mistaken for track 1
  // actually starting. A ref (not state) because startSession needs to flip
  // it synchronously, read by a callback closure that's only ever created
  // once (the effect below only depends on [identity]).
  const hasSessionStartRef = useRef(false);
  const [isPaused, setIsPaused] = useState(true);
  const { run, className: startLoadingClassName } = useAsyncAction();
  const { run: runCloseSession, isArmed: isCloseArmed } = useConfirmAction();

  const isWaiting = !!identity && !hasSessionStart && !isChangingTheme;

  const dismissHint = () => setIsHintSeen(true);

  const settingsPanel = useRef();

  const openSettings = () => {
    dismissHint();
    setIsSettingsOpen(true);
  };

  // Closing keeps what was changed; a wrong value keeps the panel open.
  const closeSettings = async () => {
    if (await settingsPanel.current.save()) setIsSettingsOpen(false);
  };

  const toggleSettings = () =>
    isSettingsOpen ? closeSettings() : openSettings();

  useTopBarAction({
    enabled: isWaiting,
    icon: isSettingsOpen ? "close" : "settings",
    label: isSettingsOpen ? "Fermer les réglages" : "Réglages de la partie",
    onClick: toggleSettings,
  });

  // Before the start, only players waiting in the room are worth a warning.
  const hasOtherPlayers = challengers.some(
    ({ uuid }) => uuid !== selfPlayer?.uuid,
  );

  useCancellableGame({
    enabled: !!identity,
    needsConfirm: hasSessionStart || hasOtherPlayers,
    onCancel: () => {
      musicProvider.getPlayer()?.pause?.();
      socket.emit("closeSession", { sessionUuid: SESSION_UUID });
    },
  });

  useEffect(() => {
    if (!isSettingsOpen) return;

    const onKeyDown = (event) => event.key === "Escape" && closeSettings();

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!identity) return;

    socket.on("challengersUpdate", setChallengers);

    musicProvider.setupPlayer(
      (readyDeviceId) => setDeviceId(readyDeviceId),
      (message) => showToast(message, { persistent: true }),
    );

    socket.emit(
      "join",
      {
        sessionUuid: SESSION_UUID,
        player: { name: identity.name, avatar: identity.avatar, teamUuid: "" },
      },
      (response) => {
        setSelfPlayer(response.player);
        setChallengers(response.challengers);
        setChallengeTimerSeconds(response.challengeTimerSeconds);
        setChallengeCooldownSeconds(response.challengeCooldownSeconds);
        setAlmostPoints(response.almostPoints);
        setFullPoints(response.fullPoints);
        setTotalTracks(response.totalTracks);
        setPlayedCount(response.playedCount);
      },
    );

    // No visible "current/next track" display in this mode (unlike the
    // classic Player component) — this callback only exists to broadcast the
    // newly-current track privately to every player's screen, via the
    // dedicated trackReady relay, once the SDK actually reports it changed.
    let lastTrackName = "";
    musicProvider.setPlayerStateChangeCb((state) => {
      // Both providers can report no state at all right after connecting
      // (see Player.jsx's own guard for the same Spotify SDK quirk) —
      // ignored rather than applied.
      if (!state) return;

      setIsPaused(state.paused);
      socket.emit("playbackStateChanged", {
        sessionUuid: SESSION_UUID,
        isPlaying: !state.paused,
      });

      // Nothing has actually started yet — don't let a stray pre-session
      // event prime lastTrackName, or track 1's genuine load would look
      // like a no-op (same name already seen) and never get announced.
      if (!hasSessionStartRef.current) return;

      const playing = state.track_window?.current_track;
      if (playing && playing.name && playing.name !== lastTrackName) {
        lastTrackName = playing.name;
        const track = withThemeNames(playing, tracksRef.current);
        socket.emit("trackReady", {
          sessionUuid: SESSION_UUID,
          track: {
            name: track.name,
            artists: (track.artists || [])
              .map((artist) => artist.name)
              .join(", ")
              .trim(),
            image: track.album?.images?.[0]?.url,
          },
        });
      }
    });

    // The only client that can drive playback for the whole room: whoever
    // scores (or the host's own "Skip") triggers this broadcast, and this is
    // the one tab holding the actual Spotify/Apple Music player instance.
    const skipTrack = () => musicProvider.getPlayer().nextTrack?.();
    socket.on("startNewChallenge", skipTrack);
    // Same player instance is the one that must stop the music as soon as
    // anyone buzzes in (mirrors ManageSession.jsx's classic-mode handler).
    // Playback stays paused through the timeout and the answer-reveal
    // screen, resuming only once the challenger submits (Fake news / Title
    // or Artist / Jackpot) — server emits challengerRelease for all three,
    // whether or not that submission also advances the track.
    const pausePlayback = () => musicProvider.getPlayer().pause?.();
    const resumePlayback = () => musicProvider.getPlayer().resume?.();
    socket.on("lockChallenge", pausePlayback);
    socket.on("challengerRelease", resumePlayback);
    // Keeps the "Skip" button's last-track check (below) accurate as the
    // session progresses — the join response above only gives its value at
    // join time, before any track has actually played.
    const countPlayed = ({ playedCount: newPlayedCount }) => {
      if (newPlayedCount !== undefined) setPlayedCount(newPlayedCount);
    };
    socket.on("trackReady", countPlayed);

    return () => {
      socket.off?.("challengersUpdate", setChallengers);
      socket.off?.("startNewChallenge", skipTrack);
      socket.off?.("lockChallenge", pausePlayback);
      socket.off?.("challengerRelease", resumePlayback);
      socket.off?.("trackReady", countPlayed);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity]);

  if (!provider) {
    return <Navigate to="/" replace />;
  }

  const startSession = () => {
    // See ManageSession.jsx: unlocks mobile autoplay policies before the
    // remote play command below, otherwise playback stays paused on Android.
    musicProvider.getPlayer().activateElement?.();
    // Flipped before the actual play command below (not in its .then()) so
    // whichever player_state_changed event genuinely reports track 1 —
    // whether it arrives before or after startPlayer's fetch resolves — is
    // captured instead of ignored as a pre-session stray.
    hasSessionStartRef.current = true;
    setStartError("");
    setIsStarting(true);
    const trackUris = selectedTracks.map(({ track }) => track.uri);

    return run(() =>
      musicProvider.startPlayer(deviceId, trackUris).then(() => {
        // Starts playback immediately rather than cueing track 1 paused —
        // unlike Spotify (whose play endpoint autoplays on its own),
        // Apple Music's setQueue() never starts playback by itself, so this
        // resume() is what makes both providers actually start playing here.
        musicProvider.getPlayer().resume?.();
        setHasSessionStart(true);
      }),
    ).catch(() => {
      hasSessionStartRef.current = false;
      setIsStarting(false);
      setStartError("La lecture n'a pas démarré : réessaie.");
    });
  };

  const start = () => {
    if (!deviceId) {
      setStartError("Le lecteur se connecte : réessaie dans un instant.");
      return;
    }

    startSession();
  };

  const settings = {
    totalTracks,
    timerSeconds: challengeTimerSeconds,
    cooldownSeconds: challengeCooldownSeconds,
    almostPoints,
    fullPoints,
  };

  // The players already in the room are told by the server.
  const saveSettings = async (next) => {
    const merged = { ...settings, ...next };

    if (JSON.stringify(merged) === JSON.stringify(settings)) return;

    // Another count of songs takes another playlist.
    if (merged.totalTracks !== totalTracks) {
      const playlist = await buildPlaylist(
        musicProvider,
        theme,
        merged.totalTracks,
      );
      setSelectedTracks(playlist.tracks);
    }

    setChallengeTimerSeconds(merged.timerSeconds);
    setAlmostPoints(merged.almostPoints);
    setTotalTracks(merged.totalTracks);
    socket.emit("updateSettings", { sessionUuid: SESSION_UUID, ...merged });
  };

  const changeTheme = async (choice) => {
    const playlist = await buildPlaylist(musicProvider, choice, totalTracks);
    setSelectedTracks(playlist.tracks);
    setTheme(playlist.theme);
    setIsChangingTheme(false);
  };

  const closeSession = () =>
    runCloseSession(() => {
      musicProvider.getPlayer().pause?.();
      socket.emit("closeSession", { sessionUuid: SESSION_UUID });
      navigate("/");
    });

  if (!identity) {
    return (
      <div className="EverybodyPlaysHost">
        {isAuthenticated ? (
          <ConfigureEverybodyPlaysSession
            sessionUuid={SESSION_UUID}
            socket={socket}
            onLaunch={({ name, avatar, tracks, theme, settings }) => {
              setIdentity({ name, avatar });
              setSelectedTracks(tracks);
              setTheme(theme);
              setChallengeTimerSeconds(settings.timerSeconds);
              setChallengeCooldownSeconds(settings.cooldownSeconds);
              setAlmostPoints(settings.almostPoints);
              setFullPoints(settings.fullPoints);
              setTotalTracks(settings.totalTracks);
            }}
          />
        ) : (
          <>
            <h1>Everybody plays</h1>
            <p>Connecting…</p>
          </>
        )}
      </div>
    );
  }

  const joinUrl = `${window.origin}/session/${SESSION_UUID}`;
  // Nothing left to skip to once the last track is up — Play.jsx's own
  // final-score dialog takes over from there instead.
  const isLastTrack = totalTracks > 0 && playedCount >= totalTracks;

  return (
    <section className="EverybodyPlaysHost">
      {isWaiting && (
        <>
          {/* Out of reach while the settings panel covers it. */}
          <div className="EverybodyPlaysHost-room" inert={isSettingsOpen}>
            <WaitingRoom
              joinUrl={joinUrl}
              theme={theme}
              players={challengers}
              selfUuid={selfPlayer?.uuid}
              error={startError}
              busy={isStarting}
              onStart={start}
            />
          </div>
          {!isHintSeen && (
            <SettingsHint onDiscover={openSettings} onDismiss={dismissHint} />
          )}
          <SettingsPanel
            ref={settingsPanel}
            open={isSettingsOpen}
            settings={settings}
            theme={theme}
            onSave={saveSettings}
            onChangeTheme={async () => {
              if (await settingsPanel.current.save()) {
                setIsSettingsOpen(false);
                setIsChangingTheme(true);
              }
            }}
            onCancelGame={() => {
              socket.emit("closeSession", { sessionUuid: SESSION_UUID });
              navigate("/");
            }}
          />
        </>
      )}

      {isChangingTheme && (
        <ThemeStep
          initialTheme={theme}
          submitLabel="Valider le thème"
          busyLabel="Génération…"
          onSubmit={changeTheme}
        />
      )}

      {/* Mounted before the game starts, so it misses none of its events. */}
      <div className="EverybodyPlaysHost-game" hidden={!hasSessionStart}>
        <h1 className="visually-hidden">Everybody plays</h1>

        <button
          type="button"
          className="settings-trigger"
          popoverTarget={HOST_CONTROLS_ID}
          popoverTargetAction="show"
        >
          <MdSettings aria-hidden="true" />
          Settings
          <MdExpandMore aria-hidden="true" />
        </button>

        <div id={HOST_CONTROLS_ID} popover="auto" className="host-controls">
          <button
            type="button"
            className="host-controls-opener"
            popoverTarget={HOST_CONTROLS_ID}
            popoverTargetAction="hide"
          >
            Hide settings
            <MdExpandLess aria-hidden="true" />
          </button>
          {hasSessionStart && (
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="toggle-play-pause-btn"
              aria-label={isPaused ? "Play" : "Pause"}
              onClick={() => musicProvider.getPlayer().togglePlay()}
            >
              {isPaused ? <FaPlay /> : <FaPause />}
            </button>
          )}
          {hasSessionStart && !isLastTrack && (
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="skip-track-btn"
              onClick={() => socket.emit("startNewChallenge", SESSION_UUID)}
            >
              <MdSkipNext aria-hidden="true" /> Skip
            </button>
          )}
          <div className="host-controls-row">
            {deviceId && (
              <button
                type="button"
                className={`btn btn-danger close-session-btn ${
                  isCloseArmed ? "btn-confirm is-armed" : ""
                }`.trim()}
                data-testid="close-session-btn"
                onClick={closeSession}
              >
                {isCloseArmed
                  ? "Click again to confirm"
                  : "Close the session for all players"}
              </button>
            )}
            <JoinCode joinUrl={joinUrl} variant="button" />
          </div>
        </div>

        {TrackListDebug && (
          <Suspense fallback={null}>
            <TrackListDebug tracks={selectedTracks} />
          </Suspense>
        )}

        {selfPlayer && (
          <Play
            mode="everybodyPlays"
            sessionUuid={SESSION_UUID}
            player={selfPlayer}
            socket={socket}
            challengers={challengers}
            timerSeconds={challengeTimerSeconds}
            cooldownSeconds={challengeCooldownSeconds}
            almostPoints={almostPoints}
            fullPoints={fullPoints}
            totalTracks={totalTracks}
            playedCount={playedCount}
            isHost
            onSkipTrack={() => socket.emit("startNewChallenge", SESSION_UUID)}
            onLeave={closeSession}
          />
        )}
      </div>
    </section>
  );
};

export { EverybodyPlaysHost };
