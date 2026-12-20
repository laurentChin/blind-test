jest.mock("@design-system/Vinyle/audioContext");

const createContext = () => {
  const sources = [];
  const gains = [];
  const context = {
    currentTime: 3,
    destination: {},
    decodeAudioData: jest.fn((data, resolve) =>
      resolve({ decoded: data, duration: 2.8 }),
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

describe("applause", () => {
  let applause;
  let getAudioContext;
  let audio;

  beforeEach(() => {
    // The loaded sound is kept by the module: a fresh one for each test.
    jest.isolateModules(() => {
      getAudioContext = require("@design-system/Vinyle/audioContext").default;
      applause = require("@helpers/applause");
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

  it("loads its own file, once", async () => {
    await applause.loadApplause();
    await applause.loadApplause();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("applaudissements-bar.mp3");
  });

  it("plays it at once, as loud as the booing", async () => {
    await applause.loadApplause();
    applause.default();

    expect(audio.sources[0].buffer).toEqual({
      decoded: "bytes",
      duration: 2.8,
    });
    expect(audio.sources[0].start).toHaveBeenCalledWith();
    expect(audio.gains[0].gain.value).toBe(4.6);
    expect(audio.gains[0].connect).toHaveBeenCalledWith(
      audio.context.destination,
    );
  });

  it("skips it rather than play it late when not loaded yet, and loads it", () => {
    applause.default();

    expect(audio.sources).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("stays silent when the file cannot be loaded", async () => {
    fetch.mockRejectedValue(new Error("offline"));
    expect(await applause.loadApplause()).toBeNull();

    expect(() => applause.default()).not.toThrow();
    expect(audio.sources).toHaveLength(0);
  });

  it("stays silent where there is no audio to be had", () => {
    getAudioContext.mockImplementation(() => {
      throw new Error("no audio");
    });

    expect(applause.loadApplause()).toBeNull();
    expect(() => applause.default()).not.toThrow();
  });
});
