import getAudioContext from "@design-system/Vinyle/audioContext";
import gongUrl from "@helpers/sounds/gong-fin-de-timer.mp3";

// The gong that ends the answer timer, 3.2 s: two strikes 1 s apart, the
// second when the record of the player who buzzed lands on the cover. The file
// is at about -16 LUFS: lowered to the -20 of the other sounds of the game.
const LEVEL = 0.63;
// Cut short when the player answers, under the applause or the music.
const FADE_OUT_S = 0.15;

let buffer = null;
let loading = null;
let playing = null;

const decode = (context, data) =>
  // The callbacks: older Safari returns no promise.
  new Promise((resolve, reject) => {
    context.decodeAudioData(data, resolve, reject);
  });

/**
 * Fetches and decodes the gong once, so that it starts exactly at 0. Call it
 * well before the first timer ends, from something the player did if possible.
 */
const loadGong = () => {
  if (buffer || loading) return loading;
  let context;
  try {
    context = getAudioContext();
  } catch {
    return null;
  }
  if (!context) return null;

  loading = fetch(gongUrl)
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

/** Fades out the gong if it is still ringing. */
const stopGong = () => {
  if (!playing) return;
  const { source, gain } = playing;
  playing = null;
  const now = gain.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
  source.stop(now + FADE_OUT_S);
};

/**
 * Plays the gong through the shared audio context. Not loaded yet, it is
 * skipped rather than late, and loaded for the next time.
 */
const playGong = () => {
  if (!buffer) {
    loadGong();
    return;
  }
  let context;
  try {
    context = getAudioContext();
  } catch {
    return;
  }
  if (!context) return;

  stopGong();
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = LEVEL;
  source.connect(gain).connect(context.destination);
  const current = { source, gain };
  source.onended = () => {
    if (playing === current) playing = null;
  };
  playing = current;
  source.start();
};

export { loadGong, playGong, stopGong };
