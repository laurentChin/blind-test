import { useCallback, useEffect, useRef } from "react";

import getAudioContext from "@design-system/Vinyle/audioContext";
import playApplause, { loadApplause } from "@helpers/applause";
import {
  booingLeft,
  loadBooing,
  playBooing,
  stopBooing,
} from "@helpers/booing";
import { loadGong, playGong, stopGong } from "@helpers/gong";
import playScratch from "@helpers/scratch";

/**
 * The sounds of the game, played only by the device that plays the music: the
 * one everybody listens to. A scratch when a player buzzes and, with
 * `applause`, applause when one scores, whoever they are. With `gong`, a gong
 * when the answer timer ends, faded out as soon as the player answers. With
 * `booing`, a crowd that boos a player who found nothing.
 *
 * Call `unlock` from the press that starts the game: browsers refuse any sound
 * before one, and these are caused by other players. It also loads the gong,
 * so that it starts exactly at 0, the applause and the booing. Call `scratch`
 * when the host buzzes (`selfUuid`), so their own is heard without waiting for
 * the server.
 *
 * `booingLeft` tells how long the booing still lasts, so that the music waits
 * for it; `stopBooing` cuts it short.
 */
const useHostSounds = (
  socket,
  { selfUuid, applause = false, gong = false, booing = false } = {},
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
    const stopListening = [
      () => socket.off?.("lockChallenge", onBuzz),
      () => socket.off?.("challengeResult", onResult),
    ];

    if (applause) {
      // Loaded at the latest by a buzz, should the page have been reloaded.
      const onApplauseBuzz = () => loadApplause();
      socket.on("lockChallenge", onApplauseBuzz);
      stopListening.push(() => socket.off?.("lockChallenge", onApplauseBuzz));
    }

    if (booing) {
      // Loaded at the latest by a buzz, should the page have been reloaded.
      const onBooingBuzz = () => loadBooing();
      socket.on("lockChallenge", onBooingBuzz);
      socket.on("wrongAnswer", playBooing);
      // Another buzz, the next track: the booing gives way.
      const giveWay = ["lockChallenge", "countdownStarted"];
      giveWay.forEach((event) => socket.on(event, stopBooing));
      stopListening.push(() => {
        socket.off?.("lockChallenge", onBooingBuzz);
        socket.off?.("wrongAnswer", playBooing);
        giveWay.forEach((event) => socket.off?.(event, stopBooing));
        stopBooing();
      });
    }

    if (!gong) return () => stopListening.forEach((stop) => stop());

    // Loaded at the latest by a buzz, should the page have been reloaded
    // since the game started: the timer gives it seconds.
    const onGongBuzz = () => loadGong();
    socket.on("lockChallenge", onGongBuzz);
    socket.on("challengeTimedOut", playGong);
    // The answer, the music again, the next track: the gong gives way.
    const giveWay = [
      "challengeResult",
      "wrongAnswer",
      "challengerRelease",
      "countdownStarted",
    ];
    giveWay.forEach((event) => socket.on(event, stopGong));

    return () => {
      stopListening.forEach((stop) => stop());
      socket.off?.("lockChallenge", onGongBuzz);
      socket.off?.("challengeTimedOut", playGong);
      giveWay.forEach((event) => socket.off?.(event, stopGong));
      stopGong();
    };
  }, [socket, applause, gong, booing]);

  const unlock = useCallback(() => {
    try {
      getAudioContext();
    } catch {
      // The game goes on without its sounds.
      return;
    }
    if (applause) loadApplause();
    if (gong) loadGong();
    if (booing) loadBooing();
  }, [applause, gong, booing]);

  return { unlock, scratch: playScratch, booingLeft, stopBooing };
};

export { useHostSounds };
