import { useCallback, useEffect, useRef, useState } from "react";

import { useToast } from "@components/Toast/Toast";
import { MUSIC_PROVIDERS } from "@contexts/MusicProvider";
import { findTrack } from "@pages/EverybodyPlays/playlistGenerator";

const PROVIDER_NAMES = {
  [MUSIC_PROVIDERS.SPOTIFY]: "Spotify",
  [MUSIC_PROVIDERS.APPLE_MUSIC]: "Apple Music",
};

// A search result and the theme's track made from it are the same song. A
// provider's own track (`uri`) is only itself.
const trackKey = ({ uri, title, performers, year }) =>
  uri ?? [title, ...performers, year].join("\n");

const IDLE = { key: null, status: "idle" };

// Plays one track at a time on the connected provider, as an ad-hoc queue of
// a single song: no playlist of the account is read or written.
function useTrackPreview({ musicProvider, provider, isConnected }) {
  const showToast = useToast();
  const [deviceId, setDeviceId] = useState(null);
  const [current, setCurrent] = useState(IDLE);
  // The latest request wins: a slower lookup must not start over it.
  const request = useRef(0);
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (!isConnected) return;

    let isActive = true;
    const report = (message) => showToast(message, { persistent: true });

    musicProvider.setPlayerStateChangeCb((state) => {
      if (!isActive || !state) return;

      setCurrent((previous) =>
        previous.key === null || previous.status === "loading"
          ? previous
          : { ...previous, status: state.paused ? "paused" : "playing" }
      );
    });

    // Spotify returns nothing here, Apple Music a promise that can reject.
    Promise.resolve(
      musicProvider.setupPlayer((id) => isActive && setDeviceId(id), report)
    ).catch(() => report("The player couldn't be started."));

    return () => {
      isActive = false;
      request.current += 1;
      musicProvider.setPlayerStateChangeCb(() => {});
      if (hasPlayed.current) {
        hasPlayed.current = false;
        musicProvider.getPlayer().pause?.();
      }
      setDeviceId(null);
      setCurrent(IDLE);
    };
  }, [isConnected, musicProvider, showToast]);

  const toggle = useCallback(
    async (track) => {
      const key = trackKey(track);

      if (current.key === key) {
        if (current.status !== "loading") {
          musicProvider.getPlayer().togglePlay();
        }
        return;
      }

      const id = ++request.current;
      const isStale = () => request.current !== id;
      const fail = (message) => {
        setCurrent(IDLE);
        showToast(message);
      };

      if (hasPlayed.current) {
        musicProvider.getPlayer().pause?.();
      }
      setCurrent({ key, status: "loading" });

      try {
        const found = track.uri
          ? track
          : await findTrack(musicProvider, track);

        if (isStale()) return;

        if (!found) {
          fail(`${track.title} wasn't found on ${PROVIDER_NAMES[provider]}`);
          return;
        }

        await musicProvider.startPlayer(deviceId, [found.uri]);
        // Apple Music only loads the queue.
        if (provider === MUSIC_PROVIDERS.APPLE_MUSIC && !isStale()) {
          await musicProvider.getPlayer().resume();
        }

        if (isStale()) return;

        hasPlayed.current = true;
        setCurrent({ key, status: "playing" });
      } catch {
        if (!isStale()) {
          fail(`${track.title} couldn't be played`);
        }
      }
    },
    [current, deviceId, musicProvider, provider, showToast]
  );

  const stop = useCallback(() => {
    request.current += 1;
    if (hasPlayed.current) {
      hasPlayed.current = false;
      musicProvider.getPlayer().pause?.();
    }
    setCurrent(IDLE);
  }, [musicProvider]);

  const statusOf = useCallback(
    (track) => (current.key === trackKey(track) ? current.status : "idle"),
    [current]
  );

  return { isReady: deviceId !== null, statusOf, stop, toggle };
}

export { useTrackPreview };
