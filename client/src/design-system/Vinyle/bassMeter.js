// The energy of the bass of the music playing, for the sound beat circles.
//
// An `<audio>` element can be routed into Web Audio only once in its life, so
// its analyser is kept here for good, and every record shares one context.

const FFT_SIZE = 1024;
// About 40–220 Hz at that size.
const BASS_BINS = [1, 5];

let context = null;
const analysers = new WeakMap();

// A cross-origin track that is not fetched with CORS cannot be analysed: worse,
// once routed into Web Audio it would play silence. Such a track is left alone,
// and the circles follow the Figma pattern instead.
const isReadable = (audio) => {
  if (audio.crossOrigin) return true;
  try {
    const url = new URL(audio.currentSrc || audio.src, window.location.href);
    return url.protocol === "blob:" || url.protocol === "data:"
      ? true
      : url.origin === window.location.origin;
  } catch {
    return false;
  }
};

const analyserOf = (audio) => {
  if (analysers.has(audio)) return analysers.get(audio);

  let analyser = null;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (AudioContext && isReadable(audio)) {
      context ??= new AudioContext();
      const source = context.createMediaElementSource(audio);
      analyser = context.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      analyser.connect(context.destination);
    }
  } catch {
    analyser = null;
  }
  analysers.set(audio, analyser);

  return analyser;
};

/**
 * Returns a function giving the level of the bass, from 0 to 1, at each frame,
 * or `null` when the track can't be analysed.
 *
 * Call it only once the track plays: browsers start an audio context only
 * after the player has done something on the page.
 */
const createBassMeter = (audio) => {
  const analyser = audio ? analyserOf(audio) : null;
  if (!analyser) return () => null;

  if (context.state === "suspended") context.resume();

  const bins = new Uint8Array(analyser.frequencyBinCount);
  const [first, last] = BASS_BINS;
  let envelope = 0;
  let peak = 0.3;

  return () => {
    analyser.getByteFrequencyData(bins);
    let sum = 0;
    for (let i = first; i <= last; i += 1) sum += bins[i];
    const raw = sum / ((last - first + 1) * 255);

    // A fast attack and a soft release, over an adaptive range.
    envelope += (raw - envelope) * (raw > envelope ? 0.6 : 0.12);
    peak = Math.max(envelope, peak * 0.997, 0.15);
    const floor = peak * 0.55;

    return Math.max(0, (envelope - floor) / (peak - floor)) ** 1.4;
  };
};

export default createBassMeter;
