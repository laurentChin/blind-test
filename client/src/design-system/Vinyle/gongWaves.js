// The waves of the gong: at each strike, the three circles of the sound beat
// come out from under the record, then melt into the backdrop.
//
// Outer, middle, small, as in the DOM: the scale that hides each one under the
// record, and the furthest it goes while the music plays.
const HIDDEN = [272 / 424, 272 / 378, 272 / 316];
const FURTHEST = [1.2, 1.1, 1.08];
// The small one first, then the middle one, then the outer one.
const DELAYS = [140, 70, 0];
const GROW_MS = 620;
const FADE_FROM = 260;
// The last strike rings longer.
const FADE_MS = [700, 1300];

const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (t) => Math.min(1, Math.max(0, t));

/**
 * The circles `elapsed` ms after the first strike, the strikes given in ms
 * from it: `{ fade, scales, done }`, `done` once the last wave has melted.
 */
const gongWaves = (elapsed, strikes) => {
  const t = Math.max(0, elapsed);
  const last = strikes.length - 1;
  let i = last;
  while (i > 0 && t < strikes[i]) i -= 1;
  const since = t - strikes[i];
  const fade =
    1 - smooth(clamp((since - FADE_FROM) / FADE_MS[i === last ? 1 : 0]));
  const scales = HIDDEN.map((hidden, c) => {
    const grown = easeOut(clamp((since - DELAYS[c]) / GROW_MS));
    return hidden + (FURTHEST[c] - hidden) * grown;
  });

  return { fade, scales, done: t >= strikes[last] + FADE_FROM + FADE_MS[1] };
};

export default gongWaves;
export { HIDDEN, FURTHEST };
