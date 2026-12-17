import { useCallback, useEffect, useRef } from "react";

import getAudioContext from "@design-system/Vinyle/audioContext";
import playApplause from "@helpers/applause";
import { loadGong, playGong, stopGong } from "@helpers/gong";
import playScratch from "@helpers/scratch";

/**
 * The sounds of the game, played only by the device that plays the music: the
 * one everybody listens to. A scratch when a player buzzes and, with
 * `applause`, applause when one scores, whoever they are. With `gong`, a gong
 * when the answer timer ends, faded out as soon as the player answers.
 *
 * Call `unlock` from the press that starts the game: browsers refuse any sound
 * before one, and these are caused by other players. It also loads the gong,
 * so that it starts exactly at 0. Call `scratch` when
 * the host buzzes (`selfUuid`), so their own is heard without waiting for the
 * server.
 */
const useHostSounds = (
  socket,
  { selfUuid, applause = false, gong = false } = {},
) => {
  // Known only once the host has joined, after the listeners are in place.
  const selfUuidRef = useRef(selfUuid);
  selfUuidRef.current = selfUuid;

  useEffect(() => {
    const onBuzz = (uuid) => {
      // The host's own was heard when they pressed.
      if (selfUuidRef.current && uuid === selfUuidRef.current) return;
      playScratch();
    };
    const onResult = ({ score }) => {
      if (applause && score > 0) playApplause();
    };
    socket.on("lockChallenge", onBuzz);
    socket.on("challengeResult", onResult);
    if (!gong) {
      return () => {
        socket.off?.("lockChallenge", onBuzz);
        socket.off?.("challengeResult", onResult);
      };
    }

    // Loaded at the latest by a buzz, should the page have been reloaded
    // since the game started: the timer gives it seconds.
    const onGongBuzz = () => loadGong();
    socket.on("lockChallenge", onGongBuzz);
    socket.on("challengeTimedOut", playGong);
    // The answer, the music again, the next track: the gong gives way.
    const giveWay = ["challengeResult", "challengerRelease", "countdownStarted"];
    giveWay.forEach((event) => socket.on(event, stopGong));

    return () => {
      socket.off?.("lockChallenge", onBuzz);
      socket.off?.("challengeResult", onResult);
      socket.off?.("lockChallenge", onGongBuzz);
      socket.off?.("challengeTimedOut", playGong);
      giveWay.forEach((event) => socket.off?.(event, stopGong));
      stopGong();
    };
  }, [socket, applause, gong]);

  const unlock = useCallback(() => {
    try {
      getAudioContext();
    } catch {
      // The game goes on without its sounds.
      return;
    }
    if (gong) loadGong();
  }, [gong]);

  return { unlock, scratch: playScratch };
};

export { useHostSounds };
