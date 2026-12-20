import { renderHook } from "@testing-library/react";

import getAudioContext from "@design-system/Vinyle/audioContext";
import { useHostSounds } from "@/hooks/useHostSounds";
import playApplause, { loadApplause } from "@helpers/applause";
import { loadBooing, playBooing, stopBooing } from "@helpers/booing";
import { loadGong, playGong, stopGong } from "@helpers/gong";
import playScratch from "@helpers/scratch";

jest.mock("@design-system/Vinyle/audioContext");
jest.mock("@helpers/applause");
jest.mock("@helpers/booing");
jest.mock("@helpers/gong");
jest.mock("@helpers/scratch");

const createSocket = () => {
  const listeners = {};

  return {
    on: (event, listener) => {
      listeners[event] = [...(listeners[event] ?? []), listener];
    },
    off: (event, listener) => {
      listeners[event] = listeners[event].filter((other) => other !== listener);
    },
    receive: (event, payload) =>
      (listeners[event] ?? []).forEach((listener) => listener(payload)),
  };
};

describe("useHostSounds", () => {
  let socket;

  beforeEach(() => {
    jest.clearAllMocks();
    socket = createSocket();
  });

  it("scratches once when another player buzzes, however often the page renders", () => {
    const { rerender } = renderHook(() =>
      useHostSounds(socket, { selfUuid: "host" }),
    );
    rerender();
    rerender();

    socket.receive("lockChallenge", "player-2");

    expect(playScratch).toHaveBeenCalledTimes(1);
  });

  it("scratches at once when the host buzzes, and not again when the server confirms", () => {
    const { result, rerender } = renderHook(
      ({ selfUuid }) => useHostSounds(socket, { selfUuid }),
      // The host's uuid is only known once the server has answered.
      { initialProps: { selfUuid: undefined } },
    );
    rerender({ selfUuid: "host" });

    result.current.scratch();
    expect(playScratch).toHaveBeenCalledTimes(1);

    socket.receive("lockChallenge", "host");
    expect(playScratch).toHaveBeenCalledTimes(1);
  });

  it.each([0.5, 1])("applauds an answer worth %s", (score) => {
    renderHook(() => useHostSounds(socket, { applause: true }));

    socket.receive("challengeResult", { score });

    expect(playApplause).toHaveBeenCalledTimes(1);
  });

  it("does not applaud an answer worth nothing", () => {
    renderHook(() => useHostSounds(socket, { applause: true }));

    socket.receive("challengeResult", { score: 0 });

    expect(playApplause).not.toHaveBeenCalled();
  });

  it("only applauds where the game celebrates its answers", () => {
    renderHook(() => useHostSounds(socket));

    socket.receive("challengeResult", { score: 1 });

    expect(playApplause).not.toHaveBeenCalled();
  });

  it("loads the applause with the unlock, and again at a buzz should the page have been reloaded", () => {
    const { result } = renderHook(() =>
      useHostSounds(socket, { applause: true }),
    );

    result.current.unlock();
    expect(loadApplause).toHaveBeenCalledTimes(1);

    socket.receive("lockChallenge", "player-2");
    expect(loadApplause).toHaveBeenCalledTimes(2);
  });

  it("does not load the applause where the game does not celebrate its answers", () => {
    const { result } = renderHook(() => useHostSounds(socket));

    result.current.unlock();
    socket.receive("lockChallenge", "player-2");

    expect(loadApplause).not.toHaveBeenCalled();
  });

  it("unlocks the sound on request, even where there is none to be had", () => {
    const { result } = renderHook(() => useHostSounds(socket));
    expect(getAudioContext).not.toHaveBeenCalled();

    result.current.unlock();
    expect(getAudioContext).toHaveBeenCalledTimes(1);

    getAudioContext.mockImplementation(() => {
      throw new Error("no audio");
    });
    expect(() => result.current.unlock()).not.toThrow();
  });

  it("goes silent once the page is left", () => {
    const { unmount } = renderHook(() =>
      useHostSounds(socket, { applause: true }),
    );
    unmount();

    socket.receive("lockChallenge", "player-2");
    socket.receive("challengeResult", { score: 1 });

    expect(playScratch).not.toHaveBeenCalled();
    expect(playApplause).not.toHaveBeenCalled();
  });

  describe("with the gong", () => {
    // An earlier test takes the audio away.
    beforeEach(() => getAudioContext.mockReset());

    it("rings it once when the answer timer ends, whoever buzzed", () => {
      const { rerender } = renderHook(() =>
        useHostSounds(socket, { selfUuid: "host", gong: true }),
      );
      rerender();

      socket.receive("challengeTimedOut", "player-2");
      expect(playGong).toHaveBeenCalledTimes(1);

      socket.receive("challengeTimedOut", "host");
      expect(playGong).toHaveBeenCalledTimes(2);
    });

    it("only rings it where the game asks for it", () => {
      const { result } = renderHook(() => useHostSounds(socket));

      result.current.unlock();
      socket.receive("lockChallenge", "player-2");
      socket.receive("challengeTimedOut", "player-2");

      expect(loadGong).not.toHaveBeenCalled();
      expect(playGong).not.toHaveBeenCalled();
    });

    it("loads it with the unlock, and again at a buzz should the page have been reloaded", () => {
      const { result } = renderHook(() =>
        useHostSounds(socket, { gong: true }),
      );

      result.current.unlock();
      expect(loadGong).toHaveBeenCalledTimes(1);

      socket.receive("lockChallenge", "player-2");
      expect(loadGong).toHaveBeenCalledTimes(2);
    });

    it.each([
      "challengeResult",
      "wrongAnswer",
      "challengerRelease",
      "countdownStarted",
    ])(
      "fades it out on %s, under the applause, the booing or the music",
      (event) => {
        renderHook(() => useHostSounds(socket, { gong: true }));

        socket.receive(event, { score: 0 });

        expect(stopGong).toHaveBeenCalledTimes(1);
      },
    );

    it("goes silent once the page is left", () => {
      const { unmount } = renderHook(() =>
        useHostSounds(socket, { gong: true }),
      );
      unmount();
      expect(stopGong).toHaveBeenCalledTimes(1);

      socket.receive("challengeTimedOut", "player-2");
      expect(playGong).not.toHaveBeenCalled();
    });
  });

  describe("with the booing", () => {
    beforeEach(() => getAudioContext.mockReset());

    it("boos once whoever found nothing, however often the page renders", () => {
      const { rerender } = renderHook(() =>
        useHostSounds(socket, { selfUuid: "host", booing: true }),
      );
      rerender();

      socket.receive("wrongAnswer", "player-2");
      expect(playBooing).toHaveBeenCalledTimes(1);

      socket.receive("wrongAnswer", "host");
      expect(playBooing).toHaveBeenCalledTimes(2);
    });

    it("only boos where the game asks for it", () => {
      const { result } = renderHook(() => useHostSounds(socket));

      result.current.unlock();
      socket.receive("lockChallenge", "player-2");
      socket.receive("wrongAnswer", "player-2");

      expect(loadBooing).not.toHaveBeenCalled();
      expect(playBooing).not.toHaveBeenCalled();
    });

    it("loads it with the unlock, and again at a buzz should the page have been reloaded", () => {
      const { result } = renderHook(() =>
        useHostSounds(socket, { booing: true }),
      );

      result.current.unlock();
      expect(loadBooing).toHaveBeenCalledTimes(1);

      socket.receive("lockChallenge", "player-2");
      expect(loadBooing).toHaveBeenCalledTimes(2);
    });

    it.each(["lockChallenge", "countdownStarted"])(
      "stops it on %s",
      (event) => {
        renderHook(() => useHostSounds(socket, { booing: true }));

        socket.receive(event, "player-3");

        expect(stopBooing).toHaveBeenCalledTimes(1);
      },
    );

    it("goes silent once the page is left", () => {
      const { unmount } = renderHook(() =>
        useHostSounds(socket, { booing: true }),
      );
      unmount();
      expect(stopBooing).toHaveBeenCalledTimes(1);

      socket.receive("wrongAnswer", "player-2");
      expect(playBooing).not.toHaveBeenCalled();
    });
  });
});
