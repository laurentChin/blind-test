import { useCallback, useEffect, useRef } from "react";

import getAudioContext from "@design-system/Vinyle/audioContext";
import playApplause from "@helpers/applause";
import playScratch from "@helpers/scratch";

/**
 * The sounds of the game, played only by the device that plays the music: the
 * one everybody listens to. A scratch when a player buzzes and, with
 * `applause`, applause when one scores, whoever they are.
 *
 * Call `unlock` from the press that starts the game: browsers refuse any sound
 * before one, and these are caused by other players. Call `scratch` when
 * the host buzzes (`selfUuid`), so their own is heard without waiting for the
 * server.
 */
const useHostSounds = (socket, { selfUuid, applause = false } = {}) => {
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

    return () => {
      socket.off?.("lockChallenge", onBuzz);
      socket.off?.("challengeResult", onResult);
    };
  }, [socket, applause]);

  const unlock = useCallback(() => {
    try {
      getAudioContext();
    } catch {
      // The game goes on without its sounds.
    }
  }, []);

  return { unlock, scratch: playScratch };
};

export { useHostSounds };
