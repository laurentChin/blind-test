import createSoundOutput from "@helpers/soundOutput";

// Follows a sample through the nodes, as Web Audio does: the shaper reads its
// curve over [-1, 1] and holds its ends beyond.
const render = (level) => {
  const gain = { gain: { value: 1 }, connect: (next) => next };
  const shaper = { connect: jest.fn() };
  const context = {
    destination: {},
    createGain: () => gain,
    createWaveShaper: () => shaper,
  };
  const output = createSoundOutput(context, level);
  expect(output).toBe(gain);
  expect(shaper.connect).toHaveBeenCalledWith(context.destination);

  return (sample) => {
    const input = Math.max(-1, Math.min(1, sample * gain.gain.value));
    const last = shaper.curve.length - 1;

    return shaper.curve[Math.round(((input + 1) / 2) * last)];
  };
};

describe("createSoundOutput", () => {
  it("raises a sound to its level", () => {
    const play = render(4);

    expect(play(0)).toBe(0);
    expect(play(0.1)).toBeCloseTo(0.4, 2);
    expect(play(-0.1)).toBeCloseTo(-0.4, 2);
  });

  it("never lets a peak reach the maximum, where it would crackle", () => {
    const play = render(12);

    [0.1, 0.2, 0.5, 1].forEach((sample) => {
      expect(play(sample)).toBeLessThan(0.96);
      expect(play(-sample)).toBeGreaterThan(-0.96);
    });
  });
});
