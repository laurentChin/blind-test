jest.mock("@design-system/Vinyle/audioContext");

const createContext = () => {
  const sources = [];
  const gains = [];
  const context = {
    currentTime: 3,
    destination: {},
    decodeAudioData: jest.fn((data, resolve) =>
      resolve({ decoded: data, duration: 2.1 }),
    ),
    createBufferSource: jest.fn(() => {
      const source = {
        connect: jest.fn((node) => node),
        start: jest.fn(),
        stop: jest.fn(),
      };
      sources.push(source);
      return source;
    }),
    createGain: jest.fn(() => {
      const gain = {
        context,
        connect: jest.fn((node) => node),
        gain: {
          value: 1,
          cancelScheduledValues: jest.fn(),
          setValueAtTime: jest.fn(),
          linearRampToValueAtTime: jest.fn(),
        },
      };
      gains.push(gain);
      return gain;
    }),
  };

  return { context, sources, gains };
};

describe("booing", () => {
  let booing;
  let getAudioContext;
  let audio;

  beforeEach(() => {
    // The loaded sound is kept by the module: a fresh one for each test.
    jest.isolateModules(() => {
      getAudioContext = require("@design-system/Vinyle/audioContext").default;
      booing = require("@helpers/booing");
    });
    audio = createContext();
    getAudioContext.mockReturnValue(audio.context);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve("bytes"),
    });
  });

  afterEach(() => {
    delete global.fetch;
  });

  it("loads its own file", async () => {
    await booing.loadBooing();

    expect(fetch).toHaveBeenCalledWith("huees-rien.mp3");
  });

  it("plays it at once, raised to the level of the other sounds", async () => {
    await booing.loadBooing();
    booing.playBooing();

    expect(audio.sources[0].start).toHaveBeenCalledWith();
    expect(audio.gains[0].gain.value).toBe(4.6);
  });

  it("tells how long it still lasts, so that the music can wait for it", async () => {
    await booing.loadBooing();
    expect(booing.booingLeft()).toBe(0);

    booing.playBooing();
    expect(booing.booingLeft()).toBeCloseTo(2100);

    audio.context.currentTime = 4;
    expect(booing.booingLeft()).toBeCloseTo(1100);

    audio.context.currentTime = 6;
    expect(booing.booingLeft()).toBe(0);
  });

  it("lasts no more once stopped, or once over", async () => {
    await booing.loadBooing();
    booing.playBooing();
    booing.stopBooing();
    expect(booing.booingLeft()).toBe(0);
    expect(audio.sources[0].stop).toHaveBeenCalledWith(3.15);

    booing.playBooing();
    audio.sources[1].onended();
    expect(booing.booingLeft()).toBe(0);
  });

  it("lasts nothing when it could not be played, so that the music does not wait", () => {
    booing.playBooing();

    expect(audio.sources).toHaveLength(0);
    expect(booing.booingLeft()).toBe(0);
  });
});
