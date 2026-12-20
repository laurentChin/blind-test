import getAudioContext from "@design-system/Vinyle/audioContext";

// Cut short when it has to give way, to another sound or to the music.
const FADE_OUT_S = 0.15;

const decode = (context, data) =>
  // The callbacks: older Safari returns no promise.
  new Promise((resolve, reject) => {
    context.decodeAudioData(data, resolve, reject);
  });

const audioContext = () => {
  try {
    return getAudioContext();
  } catch {
    return null;
  }
};

/**
 * A recorded sound of the game, played through the shared audio context at
 * `level` (a gain) so that it sounds as loud as the others.
 *
 * - `load` fetches and decodes the file once. Call it well before the sound is
 *   needed, so that it starts on time.
 * - `play` starts it at once. Not loaded yet, it is skipped rather than late,
 *   and loaded for the next time.
 * - `stop` fades it out quickly if it is still playing.
 * - `left` tells how many milliseconds of it are still to be heard: 0 when it
 *   is not playing, could not be played, or was stopped.
 */
const createRecordedSound = (url, level) => {
  let buffer = null;
  let loading = null;
  let playing = null;

  const load = () => {
    if (buffer || loading) return loading;
    const context = audioContext();
    if (!context) return null;

    loading = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => decode(context, data))
      .then((decoded) => {
        buffer = decoded;
        return decoded;
      })
      .catch(() => {
        // Tried again at the next chance.
        loading = null;
        return null;
      });

    return loading;
  };

  const stop = () => {
    if (!playing) return;
    const { source, gain } = playing;
    playing = null;
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
    source.stop(now + FADE_OUT_S);
  };

  const play = () => {
    if (!buffer) {
      load();
      return;
    }
    const context = audioContext();
    if (!context) return;

    stop();
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = level;
    source.connect(gain).connect(context.destination);
    const current = {
      source,
      gain,
      endsAt: context.currentTime + (buffer.duration ?? 0),
    };
    source.onended = () => {
      if (playing === current) playing = null;
    };
    playing = current;
    source.start();
  };

  const left = () => {
    if (!playing) return 0;
    const { gain, endsAt } = playing;

    return Math.max(0, (endsAt - gain.context.currentTime) * 1000);
  };

  return { load, play, stop, left };
};

export default createRecordedSound;
