import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

import Vinyle from "@design-system/Vinyle/Vinyle";
import Button from "@design-system/Button/Button";
import ButtonIconGameControl from "@design-system/ButtonIconGameControl/ButtonIconGameControl";
import Icon from "@design-system/Icon/Icon";

import Victory from "@components/Victory/Victory";
import { useCancellableGame, useTopBarAction } from "@contexts/TopBarAction";
import formatPoints from "@helpers/formatPoints";
import { GameMenu } from "@pages/Session/GameMenu";

import "@design-system/effects/motion.css";
import "@pages/Session/Play.css";

if (window.Notification && window.Notification.permission !== "granted") {
  window.Notification.requestPermission();
}

// What leaving by the logo of the top bar asks a player.
const LEAVE_DIALOG = {
  title: "Quitter la partie ?",
  description: "Tu ne pourras plus répondre aux titres suivants.",
  confirmLabel: "Quitter la partie",
};

// "Et c’était…": how long it shows before the answer of a track nobody found.
// The server sends its own, this one is the host's until it answers.
const SUSPENSE_SECONDS = 2;

const ordinal = (rank) => (rank === 1 ? "1er" : `${rank}e`);

// What each screen says. `hint` is left out where the answer buttons take the
// bottom of the screen.
const copyOf = (screen, { challenger, countdownKind, winner, isWinner }) =>
  ({
    countdown:
      countdownKind === "start"
        ? { title: "C'est parti !", hint: "Prépare-toi, la musique arrive…" }
        : { title: "Titre suivant", hint: "Tiens-toi prêt…" },
    waiting: {
      title: "Ça va commencer",
      hint: "La partie démarre dès que l'animateur la lance",
    },
    listening: {
      title: "Écoute ce son",
      hint: "👆 Scratch le vinyle quand tu veux répondre",
    },
    buzz: {
      title: "Alors, c’est quoi ?",
      hint: "🎙️ Sois pas timide : balance ta réponse à voix haute",
    },
    other: {
      title: challenger ? `${challenger} répond` : "Quelqu’un répond",
      hint: "Écoute bien : tu auras peut-être ta chance",
    },
    fail: {
      title: "Et c’est un fail...",
      hint: "Attends que quelqu’un d’autre donne la bonne réponse",
    },
    cooldown: {
      title: "Trop tard...",
      hint: "Patiente un instant avant de buzzer à nouveau",
    },
    suspense: { title: "Et c’était…" },
    // Titled after the track itself.
    reveal: {
      hint: !winner
        ? "Personne n’a trouvé. Pas grave, on continue !"
        : isWinner
          ? `👏 Bravo, tu marques ${formatPoints(winner.score)}`
          : `👏 Bravo à ${winner.name} qui marque ${formatPoints(winner.score)}`,
    },
  })[screen];

const Play = ({
  sessionUuid,
  socket,
  player,
  onLeave,
  mode = "classic",
  timerSeconds = 5,
  cooldownSeconds = 2,
  almostPoints = 0.5,
  fullPoints = 1,
  isHost = false,
  isActive = true,
  isPaused,
  onTogglePlay,
  canReplay = true,
  onSkipTrack,
  onBuzz,
  joinUrl,
  restoredState,
  totalTracks,
  playedCount,
  ...props
}) => {
  const [challengers, setChallengers] = useState(props.challengers || []);
  const [songsPlayed, setSongsPlayed] = useState(playedCount ?? 0);
  const [songsTotal, setSongsTotal] = useState(totalTracks ?? 0);
  const [challengerUuid, setChallengerUuid] = useState();
  // Counts the buzzes, so each one starts its own countdown on the record.
  const [lockCount, setLockCount] = useState(0);
  const [isOnCooldown, setIsOnCooldown] = useState(false);
  const cooldownTimeoutRef = useRef();
  // "everybodyPlays" only: the current/upcoming track, privately cached from
  // the host's trackReady broadcast ahead of time and only shown once this
  // player's own challenge timer runs out (see challengeTimedOut below).
  const [currentTrack, setCurrentTrack] = useState();
  const [hasTrack, setHasTrack] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  // Locally known "already tried this track and got it wrong" — set
  // optimistically on a wrong self-report, and defensively if the server
  // rejects a buzz-in (e.g. after a refresh mid-track). Reset whenever a new
  // track is cued.
  const [isExcluded, setIsExcluded] = useState(false);
  // "everybodyPlays" only: a correct answer is broadcast to every player
  // (not just the one who scored) via challengeResult — this shows the same
  // reveal screen to everyone until the host moves the game on.
  const [isTrackRevealed, setIsTrackRevealed] = useState(false);
  // Who gave that answer, and the points it won them: { uuid, name, score }.
  const [roundWinner, setRoundWinner] = useState(null);
  // Real playback state, reported by whichever client actually drives the
  // Spotify/Apple Music player — trackReady only means a track is cued, not
  // that it's actually being played.
  const [isSongPlaying, setIsSongPlaying] = useState(false);
  // The countdown before a track, `id` telling one from the next.
  const [countdown, setCountdown] = useState(null);
  // "everybodyPlays" only: "Et c’était…", before the answer of a track nobody
  // found ({ seconds, elapsed }).
  const [suspense, setSuspense] = useState(null);
  // The points of the answer being celebrated.
  const [victory, setVictory] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const vinyle = useRef();
  const gameScreen = useRef();
  const titles = useRef();
  const finalScoreDialog = useRef();
  const countdownId = useRef(0);
  // Read by the countdown, which names the track coming when it starts: the
  // track may be cued while it still runs.
  const songsPlayedRef = useRef(songsPlayed);
  songsPlayedRef.current = songsPlayed;

  useEffect(() => {
    setChallengers(props.challengers || []);
  }, [props.challengers]);

  // Mirrors challengers above: totalTracks/playedCount only change here when
  // Session.jsx gets a fresh value from the server (on join or a
  // joinAfterRefresh reconnect) — ongoing updates during play come from the
  // trackReady handler below instead.
  useEffect(() => {
    if (totalTracks !== undefined) setSongsTotal(totalTracks);
  }, [totalTracks]);

  useEffect(() => {
    if (playedCount !== undefined) setSongsPlayed(playedCount);
  }, [playedCount]);

  const startCountdown = ({ seconds, elapsed = 0, kind }) => {
    countdownId.current += 1;
    setCountdown({
      seconds,
      elapsed,
      kind,
      id: countdownId.current,
      track: songsPlayedRef.current + 1,
    });
  };

  // Applies once, right after a refresh reconnects mid-round — restoredState
  // is null on a fresh join (nothing to restore) and only ever set once by
  // Session.jsx, so this can't clobber state from events that arrive later.
  useEffect(() => {
    if (!restoredState) return;

    const {
      currentChallenger,
      isExcluded: wasExcluded,
      currentTrack: restoredTrack,
      roundRevealed,
      roundWinner: restoredWinner,
      isPlaying,
      countdown: restoredCountdown,
      suspense: restoredSuspense,
    } = restoredState;

    if (currentChallenger) {
      setChallengerUuid(currentChallenger);

      if (mode === "everybodyPlays" && currentChallenger === player.uuid) {
        setIsRevealed(true);
      }
    }

    if (wasExcluded) setIsExcluded(true);

    if (restoredTrack) {
      setCurrentTrack(restoredTrack);
      setHasTrack(true);
    }

    if (mode === "everybodyPlays" && roundRevealed) {
      setIsTrackRevealed(true);
      setRoundWinner(restoredWinner);
      if (restoredSuspense) setSuspense(restoredSuspense);
    }

    if (restoredCountdown) startCountdown(restoredCountdown);

    setIsSongPlaying(!!isPlaying);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restoredState]);

  const resetRound = () => {
    setChallengerUuid(undefined);
    setIsRevealed(false);
    setIsExcluded(false);
    setIsTrackRevealed(false);
    setSuspense(null);
    setVictory(null);
  };

  // `reason` tells the parent why the player is out when it isn't their own
  // choice: "closed" (by the host) or "lost" (the server doesn't know it).
  const clearSession = (reason) => {
    sessionStorage.removeItem("player");
    sessionStorage.removeItem("sessionUuid");
    onLeave(reason);
  };

  // The handlers read the latest props and state through this ref, so the
  // listeners are subscribed once, and removed with the page: the socket
  // outlives it, and a stale listener would act on a screen long gone.
  const handlers = useRef();
  handlers.current = {
    challengersUpdate: setChallengers,
    playbackStateChanged: setIsSongPlaying,
    lockChallenge: (uuid) => {
      setChallengerUuid(uuid);
      setLockCount((count) => count + 1);
    },
    challengerRelease: (list) => {
      setChallengerUuid(undefined);
      setChallengers(list);
    },
    challengeTimedOut: (timedOutPlayerUuid) => {
      // Everybody plays: the timer running out is what reveals the answer —
      // there's no manual "reveal" step, so the challenger goes straight to
      // the score buttons instead of a cooldown. The lock itself stays up for
      // everyone else too (the server keeps currentChallenger set through this
      // window) until challengerRelease confirms the round is actually over —
      // otherwise a bystander could buzz in and steal the round out from under
      // the player who's still mid-reveal. Their record turns over onto the
      // cover; on every other screen, the waves of the gong come out from
      // under it, while the host's device plays the gong.
      if (mode === "everybodyPlays") {
        if (timedOutPlayerUuid === player.uuid) setIsRevealed(true);
        else vinyle.current?.gong();
        return;
      }

      setChallengerUuid(undefined);

      if (timedOutPlayerUuid !== player.uuid) return;

      clearTimeout(cooldownTimeoutRef.current);
      setIsOnCooldown(true);
      cooldownTimeoutRef.current = setTimeout(
        () => setIsOnCooldown(false),
        cooldownSeconds * 1000,
      );
    },
    countdownStarted: (next) => {
      resetRound();
      startCountdown(next);
      vinyle.current?.appear();
    },
    startNewChallenge: resetRound,
    trackReady: ({
      track,
      playedCount: newPlayedCount,
      totalTracks: newTotalTracks,
    }) => {
      setCurrentTrack(track);
      setHasTrack(true);
      setIsRevealed(false);
      setIsExcluded(false);
      setIsTrackRevealed(false);
      setSuspense(null);
      if (newPlayedCount !== undefined) setSongsPlayed(newPlayedCount);
      if (newTotalTracks !== undefined) setSongsTotal(newTotalTracks);
    },
    challengeResult: ({ track, winner }) => {
      if (mode !== "everybodyPlays") return;

      setCurrentTrack(track);
      setRoundWinner(winner);
      setIsTrackRevealed(true);
    },
    // Nobody found the track: whoever was answering is cut short, and every
    // screen shows "Et c’était…", then the answer.
    noWinnerReveal: ({ track, suspense: next }) => {
      if (track) setCurrentTrack(track);
      setChallengerUuid(undefined);
      setIsRevealed(false);
      setRoundWinner(null);
      setIsTrackRevealed(true);
      setSuspense(next);
    },
    sessionClosedByMaster: () => {
      if (window.Notification && window.Notification.permission === "granted") {
        new window.Notification("C-KOI", {
          body: "The session has been closed.",
          requireInteraction: true,
        });
      }
      clearSession("closed");
    },
  };

  useEffect(() => {
    const listeners = Object.keys(handlers.current).map((event) => [
      event,
      (payload) => handlers.current[event](payload),
    ]);
    listeners.forEach(([event, listener]) => socket.on(event, listener));

    return () => {
      listeners.forEach(([event, listener]) => socket.off(event, listener));
      clearTimeout(cooldownTimeoutRef.current);
    };
  }, [socket]);

  // A title on several lines takes room from the record in a low window: the
  // stylesheet needs its height to size it.
  useEffect(() => {
    if (!window.ResizeObserver) return undefined;

    const observer = new ResizeObserver(() =>
      gameScreen.current.style.setProperty(
        "--game-titles-height",
        `${titles.current.offsetHeight}px`,
      ),
    );
    observer.observe(titles.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!suspense) return undefined;

    const timeout = setTimeout(
      () => setSuspense(null),
      (suspense.seconds - (suspense.elapsed ?? 0)) * 1000,
    );

    return () => clearTimeout(timeout);
  }, [suspense]);

  const sendLeave = () =>
    new Promise((resolve) =>
      socket.emit("leave", { sessionUuid, playerUuid: player.uuid }, resolve),
    );

  // The host's own way out is `onLeave`, which closes the whole session.
  const leave = () => {
    setIsMenuOpen(false);
    if (isHost) {
      clearSession();
      return;
    }
    sendLeave().then(() => clearSession());
  };

  // Leaving by the logo of the top bar; the host's screen registers its own.
  useCancellableGame({
    enabled: !isHost,
    needsConfirm: true,
    dialog: LEAVE_DIALOG,
    onCancel: () => {
      sendLeave();
      sessionStorage.removeItem("player");
      sessionStorage.removeItem("sessionUuid");
    },
  });

  useTopBarAction({
    enabled: isActive,
    icon: "settings",
    label: "Menu de la partie",
    onClick: () => setIsMenuOpen(true),
  });

  const buzzIn = () => {
    onBuzz?.();
    vinyle.current?.scratch();
    socket.emit(
      "challenge",
      { sessionUuid, playerUuid: player.uuid },
      (ack) => {
        if (ack?.error === "sessionNotFound") {
          clearSession("lost");
          return;
        }

        if (ack?.rejected) setIsExcluded(true);
      },
    );
  };

  const markWrong = () => {
    socket.emit("markWrongAnswer", { sessionUuid, playerUuid: player.uuid });
    setIsRevealed(false);
    setIsExcluded(true);
  };

  const selfScore = (score) => {
    socket.emit("setScore", {
      sessionUuid,
      playerUuid: player.uuid,
      score,
      track: currentTrack,
    });
    setIsRevealed(false);
    setVictory({ points: score, isFull: score === fullPoints });
  };

  const ranked = [...challengers].sort((a, b) => b.score - a.score);
  const self = challengers.find(({ uuid }) => uuid === player.uuid);
  const rank = self
    ? 1 + ranked.filter(({ score }) => score > self.score).length
    : null;
  const lockedChallenger = challengers.find(
    ({ uuid }) => uuid === challengerUuid,
  );
  const isSelfChallenging = !!challengerUuid && challengerUuid === player.uuid;
  const isWaiting = mode === "everybodyPlays" && playedCount === 0 && !hasTrack;

  const screen = (() => {
    if (countdown) return "countdown";
    if (isTrackRevealed && suspense) return "suspense";
    if (isTrackRevealed) return "reveal";
    if (isRevealed) return "answer";
    if (isExcluded) return "fail";
    if (isSelfChallenging) return "buzz";
    if (challengerUuid) return "other";
    if (isOnCooldown) return "cooldown";
    if (isWaiting) return "waiting";
    return "listening";
  })();
  const isAnswerShown = screen === "answer" || screen === "reveal";

  // The last track's round over, the scoreboard takes the screen. Not before
  // the player has had their answer celebrated.
  const isLastTrack = songsTotal > 0 && songsPlayed >= songsTotal;
  const shouldShowFinalScore =
    mode === "everybodyPlays" &&
    isLastTrack &&
    isTrackRevealed &&
    !suspense &&
    !victory;

  useEffect(() => {
    if (shouldShowFinalScore) {
      finalScoreDialog.current?.showModal();
    } else {
      finalScoreDialog.current?.close();
    }
  }, [shouldShowFinalScore]);

  const vinyleType = {
    countdown: "timer",
    buzz: "timer",
    other: "timer-disabled",
    fail: "disabled",
    cooldown: "disabled",
    waiting: "disabled",
    suspense: "disabled",
    listening: "guess",
    answer: "reveal",
    reveal: "reveal",
  }[screen];
  // Before the first one, "Titre 1"; during a countdown, the one coming.
  const trackNumber = Math.min(
    Math.max(1, countdown?.track ?? songsPlayed),
    songsTotal,
  );
  const copy = copyOf(screen, {
    challenger: lockedChallenger?.name,
    countdownKind: countdown?.kind,
    winner: roundWinner,
    isWinner: roundWinner?.uuid === player.uuid,
  });
  const title = currentTrack?.artists || currentTrack?.name;
  const subtitle = currentTrack?.artists ? currentTrack.name : undefined;
  // The celebration covers the screen: nothing under it may be reached.
  const hasControls =
    !!onTogglePlay &&
    !victory &&
    ["listening", "buzz", "other", "fail", "suspense", "reveal"].includes(
      screen,
    );
  const isNoWinnerReveal = screen === "reveal" && !roundWinner;

  return (
    <div
      ref={gameScreen}
      className="game-screen"
      data-screen={screen}
      data-active={isActive || undefined}
      data-dark={
        ["other", "fail", "cooldown", "suspense"].includes(screen) ||
        isNoWinnerReveal ||
        undefined
      }
    >
      <div className="game-bg" aria-hidden="true">
        <span className="game-bg-dark">
          <span />
          <span />
          <span />
        </span>
      </div>
      <h1 className="visually-hidden">Partie en cours</h1>
      <div className="game-main">
        {/* What scrolls in a window too low for the game: the actions stay
            under it. */}
        <div className="game-scroll">
          <p className="game-infos">
            {songsTotal > 0 && (
              <span data-testid="song-progress">
                Titre {trackNumber}/{songsTotal}
              </span>
            )}
            {rank && <span>Classement : {ordinal(rank)}</span>}
          </p>

          {/* The live region stays, for each new screen to be announced. */}
          <div ref={titles} aria-live="polite" data-testid="game-titles">
            <div
              key={screen}
              className="game-titles game-enter"
              data-testid={isAnswerShown ? "revealed-track" : undefined}
            >
              {isAnswerShown ? (
                <>
                  <h2 className="game-title">{title}</h2>
                  {subtitle && <p className="game-subtitle">{subtitle}</p>}
                </>
              ) : (
                <h2 className="game-title">{copy.title}</h2>
              )}
            </div>
          </div>

          {/* Nothing around the record may move or fade: its circles blend into
              the backdrop. */}
          <button
            type="button"
            className="game-buzzer"
            data-testid="challenge-button"
            aria-label="Scratcher le vinyle pour répondre"
            disabled={screen !== "listening"}
            onClick={buzzIn}
          >
            <Vinyle
              ref={vinyle}
              type={vinyleType}
              playing={screen === "listening" && isSongPlaying}
              countdown={
                countdown
                  ? {
                      seconds: countdown.seconds,
                      elapsed: countdown.elapsed,
                      id: `countdown-${countdown.id}`,
                    }
                  : { seconds: timerSeconds, id: `lock-${lockCount}` }
              }
              countdownEnd={
                screen === "buzz" && mode === "everybodyPlays"
                  ? "reveal"
                  : undefined
              }
              onCountdownEnd={
                countdown ? () => setCountdown(null) : undefined
              }
              coverSrc={currentTrack?.image}
            />
          </button>

          {screen !== "answer" && (
            <p key={screen} className="game-hint game-enter">
              {copy?.hint}
            </p>
          )}
        </div>

        {screen === "answer" && (
          <div
            className="game-answer"
            role="group"
            aria-labelledby="game-answer-question"
            data-testid="reveal-container"
          >
            <p id="game-answer-question" className="game-question">
              Qu’as-tu trouvé ?
            </p>
            <div className="game-answer-row">
              <Button
                variant="secondary"
                iconLeft={<Icon name="check" />}
                data-testid="self-score-full-btn"
                onClick={() => selfScore(fullPoints)}
              >
                Tout
              </Button>
              <Button
                variant="secondary"
                iconLeft={<Icon name="close" />}
                data-testid="self-score-none-btn"
                onClick={markWrong}
              >
                Rien
              </Button>
            </div>
            {/* Worth nothing when the players must find both. */}
            {almostPoints > 0 && (
              <Button
                variant="secondary"
                size="medium"
                data-testid="self-score-almost-btn"
                onClick={() => selfScore(almostPoints)}
              >
                Titre ou artiste seul
              </Button>
            )}
          </div>
        )}

        {hasControls && (
          <div className="game-controls">
            {/* Hidden while the player is on the next track already. */}
            {canReplay && (
              <ButtonIconGameControl
                icon={isPaused ? "play" : "pause"}
                label={isPaused ? "Reprendre la lecture" : "Mettre en pause"}
                data-testid="toggle-play-pause-btn"
                onClick={onTogglePlay}
              />
            )}
            {/* On the last track, until its answer: the host can always end
                the game. */}
            {(!isLastTrack || !isTrackRevealed) && (
              <ButtonIconGameControl
                icon="skip"
                label="Passer au titre suivant"
                data-testid="skip-track-btn"
                onClick={onSkipTrack}
              />
            )}
          </div>
        )}
      </div>

      {victory && (
        <Victory
          points={victory.points}
          isFull={victory.isFull}
          onDone={() => setVictory(null)}
        />
      )}

      <dialog
        ref={finalScoreDialog}
        className="final-score-dialog"
        data-testid="final-score-dialog"
        aria-labelledby="final-score-title"
        onClick={(event) => {
          if (event.target === finalScoreDialog.current) {
            finalScoreDialog.current.close();
          }
        }}
      >
        <div className="final-score-card">
          <h2 id="final-score-title">Scores finaux</h2>
          <ol>
            {ranked.map((challenger) => (
              <li key={challenger.uuid}>
                <span>{challenger.name}</span> <span>{challenger.score}</span>
              </li>
            ))}
          </ol>
        </div>
      </dialog>

      <GameMenu
        open={isMenuOpen}
        players={ranked}
        selfUuid={player.uuid}
        joinUrl={isHost ? joinUrl : undefined}
        leaveLabel={isHost ? "Stopper la partie" : "Quitter la partie"}
        confirmLeaveLabel={isHost ? "Confirmer l’arrêt" : "Confirmer le départ"}
        onLeave={leave}
        onClose={() => setIsMenuOpen(false)}
      />
    </div>
  );
};

Play.propTypes = {
  sessionUuid: PropTypes.string.isRequired,
  mode: PropTypes.oneOf(["classic", "everybodyPlays"]),
  timerSeconds: PropTypes.number,
  cooldownSeconds: PropTypes.number,
  almostPoints: PropTypes.number,
  fullPoints: PropTypes.number,
  isHost: PropTypes.bool,
  // False while the screen is mounted but hidden, as before the host starts.
  isActive: PropTypes.bool,
  // The host's music controls, shown only with `onTogglePlay`.
  isPaused: PropTypes.bool,
  onTogglePlay: PropTypes.func,
  // False when the revealed track can't be played again.
  canReplay: PropTypes.bool,
  onSkipTrack: PropTypes.func,
  // Called as this player buzzes, before the server answers.
  onBuzz: PropTypes.func,
  joinUrl: PropTypes.string,
  totalTracks: PropTypes.number,
  playedCount: PropTypes.number,
  player: PropTypes.shape({
    uuid: PropTypes.string.isRequired,
    avatar: PropTypes.string.isRequired,
  }),
  socket: PropTypes.shape({
    emit: PropTypes.func.isRequired,
    on: PropTypes.func.isRequired,
    off: PropTypes.func.isRequired,
  }),
  onLeave: PropTypes.func.isRequired,
  challengers: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      avatar: PropTypes.string.isRequired,
    }),
  ),
  restoredState: PropTypes.shape({
    currentChallenger: PropTypes.string,
    isExcluded: PropTypes.bool,
    currentTrack: PropTypes.object,
    roundRevealed: PropTypes.bool,
    roundWinner: PropTypes.shape({
      uuid: PropTypes.string,
      name: PropTypes.string,
      score: PropTypes.number,
    }),
    isPlaying: PropTypes.bool,
    countdown: PropTypes.shape({
      kind: PropTypes.string,
      seconds: PropTypes.number,
      elapsed: PropTypes.number,
    }),
    suspense: PropTypes.shape({
      seconds: PropTypes.number,
      elapsed: PropTypes.number,
    }),
  }),
};

export { Play, SUSPENSE_SECONDS };
