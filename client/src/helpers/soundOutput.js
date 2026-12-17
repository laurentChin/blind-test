// Where a synthesised sound of the game goes out: raised to its level, then
// kept under the maximum. These sounds are random, so now and then a few of
// their peaks add up and would crackle. Below `KNEE` nothing changes; above,
// the peaks are rounded off towards `CEILING`.
const KNEE = 0.6;
const CEILING = 0.95;
// The loudest peak the curve tells apart: a shaper reads only -1 to 1, so the
// sound goes in divided by this much.
const RANGE = 4;
const CURVE_POINTS = 4097;

const round = (sample) => {
  const size = Math.abs(sample);
  if (size <= KNEE) return sample;
  const room = CEILING - KNEE;

  return Math.sign(sample) * (KNEE + room * Math.tanh((size - KNEE) / room));
};

const CURVE = Float32Array.from({ length: CURVE_POINTS }, (_, index) =>
  round(((index / (CURVE_POINTS - 1)) * 2 - 1) * RANGE),
);

const createSoundOutput = (context, level) => {
  const gain = context.createGain();
  gain.gain.value = level / RANGE;
  const limiter = context.createWaveShaper();
  limiter.curve = CURVE;
  gain.connect(limiter).connect(context.destination);

  return gain;
};

export default createSoundOutput;
