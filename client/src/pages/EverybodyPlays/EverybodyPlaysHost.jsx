import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { v4 } from "uuid";
import io from "socket.io-client";
import { Navigate, useNavigate } from "react-router-dom";

import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";
import { useProviderAuth } from "@/hooks/useProviderAuth";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useHostSounds } from "@/hooks/useHostSounds";
import { useSeenOnce } from "@/hooks/useSeenOnce";
import { useCancellableGame, useTopBarAction } from "@contexts/TopBarAction";
import { ConfigureEverybodyPlaysSession } from "@pages/EverybodyPlays/ConfigureEverybodyPlaysSession";
import { ThemeStep } from "@pages/EverybodyPlays/ThemeStep";
import { WaitingRoom } from "@pages/EverybodyPlays/WaitingRoom";
import { SettingsHint } from "@pages/EverybodyPlays/SettingsHint";
import { SettingsPanel } from "@pages/EverybodyPlays/SettingsPanel";
import { buildPlaylist } from "@pages/EverybodyPlays/buildPlaylist";
import { Play, SUSPENSE_SECONDS } from "@pages/Session/Play";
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
// The countdown shown before the first track, and between two tracks.
const COUNTDOWN_SECONDS = 3;

// What every player is told of a track.
const announcedTrack = (playing, tracks) => {
  const track = withThemeNames(playing, tracks);

  return {
    name: track.name,
    artists: (track.artists || [])
      .map((artist) => artist.name)
      .join(", ")
      .trim(),
    image: track.album?.images?.[0]?.url,
  };
};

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
  // Shown once on this browser, as the waiting room opens.
  const [isHintSeen, dismissHint] = useSeenOnce("settingsHintSeen");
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
  const { run } = useAsyncAction();
  const {
    unlock: unlockSounds,
    scratch,
    booingLeft,
    stopBooing,
  } = useHostSounds(socket, {
    selfUuid: selfPlayer?.uuid,
    applause: true,
    gong: true,
    booing: true,
  });
  // After a wrong answer, the music waits for the end of the booing. Shown as
  // playing meanwhile, so that the host can keep it paused.
  const resumeTimeout = useRef(null);
  const [isResumeAwaited, setIsResumeAwaited] = useState(false);

  const cancelResume = () => {
    clearTimeout(resumeTimeout.current);
    resumeTimeout.current = null;
    setIsResumeAwaited(false);
  };

  useEffect(() => () => clearTimeout(resumeTimeout.current), []);
  const countdownTimeout = useRef();
  // Set while a countdown runs, so a second "skip" does not start another.
  const isCountingDownRef = useRef(false);
  // Set once the track about to change has been counted down already.
  const isTrackExpectedRef = useRef(false);
  // The answer of the current track is on every screen: { winner, readyAt },
  // `readyAt` being when "Et c’était…" is over. Null while the round is on.
  const revealRef = useRef(null);
  // The track the player moved on to on its own, kept from the players until
  // its countdown. The revealed one can't be played again meanwhile.
  const pendingTrackRef = useRef(null);
  const [hasPendingTrack, setHasPendingTrack] = useState(false);

  const holdTrack = (track) => {
    pendingTrackRef.current = track;
    setHasPendingTrack(!!track);
  };

  const announceTrack = (track) =>
    socket.emit("trackReady", { sessionUuid: SESSION_UUID, track });

  // Nobody found the track: every screen shows "Et c’était…", then the answer.
  // The server answers with noWinnerReveal.
  const revealAnswer = () => {
    revealRef.current = {
      winner: false,
      readyAt: Date.now() + SUSPENSE_SECONDS * 1000,
    };
    socket.emit("revealAnswer", { sessionUuid: SESSION_UUID });
  };

  // Shows the countdown on every screen, and resolves once it is over.
  const runCountdown = (kind) => {
    isCountingDownRef.current = true;
    socket.emit("startCountdown", {
      sessionUuid: SESSION_UUID,
      seconds: COUNTDOWN_SECONDS,
      kind,
    });

    return new Promise((resolve) => {
      countdownTimeout.current = setTimeout(() => {
        isCountingDownRef.current = false;
        resolve();
      }, COUNTDOWN_SECONDS * 1000);
    });
  };

  useEffect(() => () => clearTimeout(countdownTimeout.current), []);

  // In two steps when nobody has found the track: the answer first, then the
  // next track. A press during "Et c’était…" is ignored, so that the answer
  // is not missed.
  const skipTrack = async () => {
    if (isCountingDownRef.current) return;

    cancelResume();
    stopBooing();

    const reveal = revealRef.current;
    if (!reveal) {
      musicProvider.getPlayer().pause?.();
      revealAnswer();
      return;
    }
    if (Date.now() < reveal.readyAt) return;

    musicProvider.getPlayer().pause?.();
    await runCountdown("next");

    // The player is on it already: only the players were not told yet.
    const pending = pendingTrackRef.current;
    if (pending) {
      holdTrack(null);
      announceTrack(pending);
      musicProvider.getPlayer().resume?.();
      return;
    }

    isTrackExpectedRef.current = true;
    await musicProvider.getPlayer().nextTrack?.();
    musicProvider.getPlayer().resume?.();
  };

  const isWaiting = !!identity && !hasSessionStart && !isChangingTheme;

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
      cancelResume();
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
      const hasChanged =
        playing && playing.name && playing.name !== lastTrackName;
      // The track ran to its end on its own: the player moved on to the next
      // one, or stopped after the last.
      const hasEnded = hasChanged
        ? !!lastTrackName &&
          !isTrackExpectedRef.current &&
          !isCountingDownRef.current
        : state.ended && !isCountingDownRef.current;

      if (hasEnded && revealRef.current?.winner) {
        // Someone found it: the next track comes as it always has. After the
        // last one, the final ranking is on already.
        if (!hasChanged) return;
        musicProvider.getPlayer().pause?.();
        runCountdown("next").then(() => musicProvider.getPlayer().resume?.());
      } else if (hasEnded) {
        // Nobody did: the answer first, and the next track kept from the
        // players until the host skips.
        musicProvider.getPlayer().pause?.();
        if (!revealRef.current) revealAnswer();
      }

      if (!hasChanged) return;

      isTrackExpectedRef.current = false;
      lastTrackName = playing.name;
      const track = announcedTrack(playing, tracksRef.current);

      if (hasEnded && !revealRef.current?.winner) {
        holdTrack(track);
        return;
      }
      announceTrack(track);
    });

    // The player instance is the one that must stop the music as soon as
    // anyone buzzes in (mirrors ManageSession.jsx's classic-mode handler).
    // Playback stays paused through the timeout and the answer-reveal
    // screen, resuming only once the challenger submits (Fake news / Title
    // or Artist / Jackpot) — server emits challengerRelease for all three,
    // whether or not that submission also advances the track. After a wrong
    // answer (wrongAnswer comes first), the booing is heard before the music.
    const pausePlayback = () => {
      cancelResume();
      musicProvider.getPlayer().pause?.();
    };
    const resumePlayback = () => {
      cancelResume();
      const wait = booingLeft();
      if (!wait) {
        musicProvider.getPlayer().resume?.();
        return;
      }
      setIsResumeAwaited(true);
      resumeTimeout.current = setTimeout(() => {
        resumeTimeout.current = null;
        setIsResumeAwaited(false);
        musicProvider.getPlayer().resume?.();
      }, wait);
    };
    socket.on("lockChallenge", pausePlayback);
    socket.on("challengerRelease", resumePlayback);
    // Keeps the "Skip" button's last-track check (below) accurate as the
    // session progresses — the join response above only gives its value at
    // join time, before any track has actually played.
    const countPlayed = ({ playedCount: newPlayedCount }) => {
      if (newPlayedCount !== undefined) setPlayedCount(newPlayedCount);
    };
    socket.on("trackReady", countPlayed);

    // The round is over once the answer is on every screen, and starts over
    // with the countdown of the next track.
    const onWinner = () => {
      revealRef.current = { winner: true, readyAt: 0 };
    };
    const onNoWinner = ({ suspense }) => {
      cancelResume();
      musicProvider.getPlayer().pause?.();
      revealRef.current = {
        winner: false,
        readyAt:
          Date.now() + (suspense.seconds - (suspense.elapsed ?? 0)) * 1000,
      };
    };
    const onRoundStart = () => {
      cancelResume();
      revealRef.current = null;
    };
    socket.on("challengeResult", onWinner);
    socket.on("noWinnerReveal", onNoWinner);
    socket.on("countdownStarted", onRoundStart);

    return () => {
      socket.off?.("challengeResult", onWinner);
      socket.off?.("noWinnerReveal", onNoWinner);
      socket.off?.("countdownStarted", onRoundStart);
      socket.off?.("challengersUpdate", setChallengers);
      socket.off?.("lockChallenge", pausePlayback);
      socket.off?.("challengerRelease", resumePlayback);
      socket.off?.("trackReady", countPlayed);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity]);

  if (!provider) {
    return <Navigate to="/" replace />;
  }

  const startSession = async () => {
    // See ManageSession.jsx: unlocks mobile autoplay policies before the
    // remote play command below, otherwise playback stays paused on Android.
    musicProvider.getPlayer().activateElement?.();
    unlockSounds();
    setStartError("");
    setIsStarting(true);
    setHasSessionStart(true);
    const trackUris = selectedTracks.map(({ track }) => track.uri);

    await runCountdown("start");

    // Flipped before the actual play command below (not in its .then()) so
    // whichever player_state_changed event genuinely reports track 1 —
    // whether it arrives before or after startPlayer's fetch resolves — is
    // captured instead of ignored as a pre-session stray.
    hasSessionStartRef.current = true;

    return run(() =>
      musicProvider.startPlayer(deviceId, trackUris).then(() => {
        // Starts playback immediately rather than cueing track 1 paused —
        // unlike Spotify (whose play endpoint autoplays on its own),
        // Apple Music's setQueue() never starts playback by itself, so this
        // resume() is what makes both providers actually start playing here.
        musicProvider.getPlayer().resume?.();
      }),
    ).catch(() => {
      hasSessionStartRef.current = false;
      setHasSessionStart(false);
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

  const closeSession = () => {
    clearTimeout(countdownTimeout.current);
    cancelResume();
    musicProvider.getPlayer().pause?.();
    socket.emit("closeSession", { sessionUuid: SESSION_UUID });
    navigate("/");
  };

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

  return (
    <section className="EverybodyPlaysHost">
      {isWaiting && (
        <>
          {/* Out of reach while the settings panel covers it. */}
          <div className="EverybodyPlaysHost-room" inert={isSettingsOpen}>
            <WaitingRoom
              joinUrl={joinUrl}
              theme={theme}
              totalTracks={totalTracks}
              players={challengers}
              selfUuid={selfPlayer?.uuid}
              error={startError}
              busy={isStarting}
              onStart={start}
            />
          </div>
          {!isHintSeen && <SettingsHint onDismiss={dismissHint} />}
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
            isActive={hasSessionStart}
            isPaused={isPaused && !isResumeAwaited}
            onTogglePlay={() =>
              // Paused during the booing: the music stays off after it.
              resumeTimeout.current
                ? cancelResume()
                : musicProvider.getPlayer().togglePlay()
            }
            canReplay={!hasPendingTrack}
            onSkipTrack={skipTrack}
            onBuzz={scratch}
            joinUrl={joinUrl}
            onLeave={closeSession}
          />
        )}
      </div>
    </section>
  );
};

export { EverybodyPlaysHost };
