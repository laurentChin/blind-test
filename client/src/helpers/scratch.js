import getAudioContext from "@design-system/Vinyle/audioContext";
import createSoundOutput from "@helpers/soundOutput";

// The "wika-wika" of the buzz, about 0.6 s: one stroke of filtered white noise
// per movement of the record, sweeping up then down, each a little shorter in
// reach and softer than the last. To be replaced one day by a recorded file.
//
// [start (s), length (s), up (1) or down (-1)]
const STROKES = [
  [0, 0.14, 1],
  [0.14, 0.15, -1],
  [0.29, 0.14, 1],
  [0.43, 0.14, -1],
];
const LOW_HZ = 350;
const HIGH_HZ = 2400;
// About -20 LUFS, like the applause: the narrow filter takes most of the noise
// away, hence the high number.
const LEVEL = 12;

const playScratch = () => {
  let context;
  try {
    context = getAudioContext();
  } catch {
    return;
  }
  if (!context) return;

  const start = context.currentTime;
  const out = createSoundOutput(context, LEVEL);
  STROKES.forEach(([at, length, direction], index) => {
    const time = start + at;
    const buffer = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * length),
      context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.random() * 2 - 1;
    }

    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 7;
    const high = HIGH_HZ - index * 350;
    const [from, to] = direction > 0 ? [LOW_HZ, high] : [high, LOW_HZ];
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(to, time + length * 0.9);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.9 - index * 0.18, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);

    noise.connect(filter).connect(gain).connect(out);
    noise.start(time);
  });
};

export default playScratch;
