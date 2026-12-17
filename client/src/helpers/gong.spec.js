jest.mock("@design-system/Vinyle/audioContext");

const createContext = () => {
  const sources = [];
  const gains = [];
  const context = {
    currentTime: 3,
    destination: {},
    decodeAudioData: jest.fn((data, resolve) => resolve({ decoded: data })),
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

describe("gong", () => {
  let gong;
  let getAudioContext;
  let audio;

  beforeEach(() => {
    // The loaded sound is kept by the module: a fresh one for each test.
    jest.isolateModules(() => {
      getAudioContext = require("@design-system/Vinyle/audioContext").default;
      gong = require("@helpers/gong");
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

  it("loads and decodes the file only once", async () => {
    await gong.loadGong();
    await gong.loadGong();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("gong-fin-de-timer.mp3");
    expect(audio.context.decodeAudioData).toHaveBeenCalledTimes(1);
  });

  it("plays it at once, through the shared audio context, once loaded", async () => {
    await gong.loadGong();
    gong.playGong();

    expect(audio.sources).toHaveLength(1);
    expect(audio.sources[0].buffer).toEqual({ decoded: "bytes" });
    expect(audio.sources[0].start).toHaveBeenCalledWith();
    expect(audio.gains[0].connect).toHaveBeenCalledWith(
      audio.context.destination,
    );
  });

  it("skips it rather than play it late when not loaded yet, and loads it", () => {
    gong.playGong();

    expect(audio.sources).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("fades it out quickly when it has to give way", async () => {
    await gong.loadGong();
    gong.playGong();
    gong.stopGong();

    const [{ gain }] = audio.gains;
    expect(gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 3.15);
    expect(audio.sources[0].stop).toHaveBeenCalledWith(3.15);

    // Once only.
    gong.stopGong();
    expect(audio.sources[0].stop).toHaveBeenCalledTimes(1);
  });

  it("tries again later when the file could not be loaded", async () => {
    fetch.mockResolvedValueOnce({ ok: false, status: 503 });
    expect(await gong.loadGong()).toBeNull();

    await gong.loadGong();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("stays silent where there is no audio to be had", () => {
    getAudioContext.mockImplementation(() => {
      throw new Error("no audio");
    });

    expect(gong.loadGong()).toBeNull();
    expect(() => gong.playGong()).not.toThrow();
  });
});
