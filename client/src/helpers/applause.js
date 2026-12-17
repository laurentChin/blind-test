import getAudioContext from "@design-system/Vinyle/audioContext";
import createSoundOutput from "@helpers/soundOutput";

// Synthesised applause, about 2.6 s: hundreds of very short claps (filtered
// noise) scattered under an envelope — rise, hold, fade — over a faint crowd.
const DURATION = 2.6;
// About -20 LUFS, the common level of the sounds of the game.
const LEVEL = 4;

const noise = (context, seconds, shape = () => 1) => {
  const buffer = context.createBuffer(
    1,
    Math.ceil(context.sampleRate * seconds),
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = (Math.random() * 2 - 1) * shape(i);
  }

  return buffer;
};

const envelope = (t) => {
  if (t < 0.25) return t / 0.25;
  if (t < DURATION * 0.55) return 1;
  return Math.max(0, 1 - (t - DURATION * 0.55) / (DURATION * 0.45));
};

const bandpass = (context, frequency, q) => {
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = q;

  return filter;
};

const synthesise = (context) => {
  const start = context.currentTime + 0.02;
  const out = createSoundOutput(context, LEVEL);

  const clap = noise(context, 0.03, (i) =>
    Math.exp(-i / (context.sampleRate * 0.006)),
  );
  for (let k = 0; k < DURATION * 38; k += 1) {
    const t = Math.random() * DURATION;
    if (Math.random() > envelope(t)) continue;

    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = clap;
    source.playbackRate.value = 0.8 + Math.random() * 0.5;
    gain.gain.value = (0.18 + Math.random() * 0.22) * envelope(t);
    source
      .connect(bandpass(context, 900 + Math.random() * 1800, 1.1))
      .connect(gain)
      .connect(out);
    source.start(start + t);
  }

  const crowd = context.createBufferSource();
  const gain = context.createGain();
  crowd.buffer = noise(context, DURATION);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.06, start + 0.3);
  gain.gain.setValueAtTime(0.06, start + DURATION * 0.55);
  gain.gain.linearRampToValueAtTime(0, start + DURATION);
  crowd
    .connect(bandpass(context, 1400, 0.5))
    .connect(gain)
    .connect(out);
  crowd.start(start);
};

// The celebration goes on without its sound where audio is not to be had.
const playApplause = () => {
  try {
    const context = getAudioContext();
    if (context) synthesise(context);
  } catch {
    // No sound.
  }
};

export default playApplause;
