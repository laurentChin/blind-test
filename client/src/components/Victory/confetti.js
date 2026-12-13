// The dots of the game backdrop lighting up: a diagonal wave from the bottom
// left to the top right, and lone sparkles around it. Only the lit dots are
// drawn, on the grid the backdrop draws them on.
const DOT = 16.486;
const STEP = 18.84;
const RADIUS = DOT / 2;
const WAVE = { period: 2600, halfWidth: 14, chance: 0.018 };
const SPARKLE_CHANCE = 0.003;
const START_LIT = 15;
const STOP_SPAWN_BEFORE = 700;

const between = (min, max) => min + Math.random() * (max - min);
const smooth = (t) => t * t * (3 - 2 * t);

// The brightness of a lit dot: up, held, down; -1 once it is out.
const levelOf = ({ start, rise, hold, fall, peak }, now) => {
  const t = now - start;
  if (t < 0) return 0;
  if (t < rise) return peak * smooth(t / rise);
  if (t < rise + hold) return peak;
  const out = (t - rise - hold) / fall;
  return out >= 1 ? -1 : peak * (1 - smooth(out));
};

/**
 * Plays the lights on `canvas` for `duration` ms and returns how to stop them.
 * With `still`, the first dots are lit and stay, nothing moving.
 */
const playConfetti = (canvas, { duration, colors, still }) => {
  const context = canvas.getContext?.("2d");
  if (!context) return () => {};

  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.scale(ratio, ratio);

  const cols = Math.ceil(width / STEP);
  const count = cols * Math.ceil(height / STEP);
  const x = (i) => (i % cols) * STEP + RADIUS;
  const y = (i) => Math.floor(i / cols) * STEP + RADIUS;
  const anyDot = () => Math.floor(Math.random() * count);
  // White more often than the three tints.
  const anyColor = () =>
    Math.random() < 0.55
      ? colors[0]
      : colors[1 + Math.floor(Math.random() * (colors.length - 1))];

  const began = performance.now();
  let lit = Array.from({ length: START_LIT }, () => ({
    dot: anyDot(),
    start: began - 200,
    rise: 1,
    hold: still ? duration : between(150, 900),
    fall: between(400, 800),
    peak: 1,
    color: colors[0],
  }));
  const light = (dot, start, rise, peak) =>
    lit.push({
      dot,
      start,
      rise,
      hold: 120,
      fall: between(500, 800),
      peak,
      color: anyColor(),
    });

  const spawn = (now, elapsed) => {
    if (now - began > duration - STOP_SPAWN_BEFORE) return;

    const front =
      -120 +
      (((now - began) % WAVE.period) / WAVE.period) * (width + height + 240);
    for (let i = 0; i < count; i += 1) {
      const along = x(i) + (height - y(i));
      if (
        Math.abs(along - front) < WAVE.halfWidth &&
        Math.random() < (WAVE.chance * elapsed) / 16
      ) {
        light(i, now, 90, 1);
      }
    }
    if (Math.random() < SPARKLE_CHANCE * elapsed) {
      light(anyDot(), now, 150, 0.8);
    }
  };

  const draw = (now) => {
    context.clearRect(0, 0, width, height);
    lit = lit.filter((event) => {
      const level = levelOf(event, now);
      if (level < 0) return false;
      context.globalAlpha = level;
      context.fillStyle = event.color;
      context.beginPath();
      context.arc(
        x(event.dot),
        y(event.dot),
        RADIUS * (1 + 0.06 * level),
        0,
        Math.PI * 2,
      );
      context.fill();
      return true;
    });
    context.globalAlpha = 1;
  };

  let previous = began;
  let frame = requestAnimationFrame(function loop(now) {
    if (!still) spawn(now, Math.min(now - previous, 64));
    previous = now;
    draw(now);
    if (lit.length || now - began < duration) {
      frame = requestAnimationFrame(loop);
    }
  });

  return () => cancelAnimationFrame(frame);
};

export default playConfetti;
