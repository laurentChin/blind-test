import React from "react";
import { render, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import {
  CancellableGameContext,
  TopBarActionContext,
} from "@contexts/TopBarAction";
import { EverybodyPlaysHost } from "@pages/EverybodyPlays/EverybodyPlaysHost";
import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";
import getAudioContext from "@design-system/Vinyle/audioContext";
import playApplause from "@helpers/applause";
import { booingLeft, playBooing, stopBooing } from "@helpers/booing";
import playScratch from "@helpers/scratch";
import { buildPlaylist } from "@pages/EverybodyPlays/buildPlaylist";

jest.mock("@design-system/Vinyle/audioContext");
jest.mock("@helpers/applause");
jest.mock("@helpers/booing");
jest.mock("@helpers/scratch");
jest.mock("@pages/EverybodyPlays/buildPlaylist");

// uuid ships ESM-only in node_modules, which Jest's default transform
// ignores — EverybodyPlaysHost only uses v4() to mint a session id, which
// doesn't need to be a real uuid for these tests.
jest.mock("uuid", () => ({ v4: () => "session-uuid-test" }));
jest.mock("qrcode", () => ({
  create: () => ({ modules: { size: 21, get: () => false } }),
  toCanvas: jest.fn(),
}));

jest.mock("@contexts/MusicProvider", () => ({
  getSelectedProvider: jest.fn(),
  useMusicProvider: jest.fn(),
}));

jest.mock("@pages/EverybodyPlays/ConfigureEverybodyPlaysSession", () => ({
  // eslint-disable-next-line react/prop-types
  ConfigureEverybodyPlaysSession: ({ onLaunch }) => (
    <button
      data-testid="mock-launch-btn"
      onClick={() =>
        onLaunch({
          name: "Alice",
          avatar: "losange-rose",
          tracks: [
            {
              track: { uri: "uri:track-0", name: "Take On Me" },
              weight: 1,
              editorial: true,
            },
            { track: { uri: "uri:track-1", name: "Africa" }, weight: 0.6 },
          ],
          theme: { themeId: "80s", name: "80s hits" },
          settings: {
            totalTracks: 10,
            timerSeconds: 5,
            cooldownSeconds: 2,
            almostPoints: 0.5,
            fullPoints: 1,
          },
        })
      }
    >
      launch
    </button>
  ),
}));

jest.mock("@pages/Session/Play", () => ({
  SUSPENSE_SECONDS: 2,
  /* eslint-disable react/prop-types */
  Play: ({
    player,
    isActive,
    canReplay,
    isPaused,
    onSkipTrack,
    onTogglePlay,
    onLeave,
    onBuzz,
  }) => (
    <div
      data-testid="mock-play"
      data-active={isActive}
      data-can-replay={canReplay}
      data-paused={isPaused}
    >
      {player.uuid}
      <button data-testid="mock-skip" onClick={onSkipTrack} />
      <button data-testid="mock-toggle" onClick={onTogglePlay} />
      <button data-testid="mock-buzz" onClick={onBuzz} />
      <button data-testid="mock-leave" onClick={() => onLeave()} />
    </div>
  ),
  /* eslint-enable react/prop-types */
}));

let socketEmit;
let socketOn;
let socketListeners;

jest.mock("socket.io-client", () =>
  jest.fn(() => ({
    emit: (...args) => socketEmit(...args),
    on: (...args) => socketOn(...args),
  })),
);

// The text of the bubble pointing at the settings button.
const HINT = /Tu peux modifier ici les réglages/;

describe("<EverybodyPlaysHost />", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    socketListeners = {};
    socketEmit = jest.fn((event, data, callback) => {
      if (event === "join" && callback) {
        callback({
          player: { uuid: "player-1", avatar: "losange-rose" },
          challengers: [],
          challengeTimerSeconds: 5,
          challengeCooldownSeconds: 2,
          almostPoints: 0.5,
          fullPoints: 1,
          totalTracks: 10,
        });
      }
    });
    socketOn = jest.fn((event, callback) => {
      (socketListeners[event] = socketListeners[event] || []).push(callback);
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  // The countdown every screen shows before a track.
  const countDown = () => act(() => jest.advanceTimersByTimeAsync(3000));

  const startGame = async (getByTestId) => {
    jest.useFakeTimers();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));
    await countDown();
  };

  it("should redirect to /create-session when no provider has been selected", () => {
    getSelectedProvider.mockReturnValue("");
    useMusicProvider.mockReturnValue({
      isAuthenticated: false,
      login: jest.fn().mockResolvedValue(),
    });

    const { container } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    expect(container.querySelector("h1")).toBeFalsy();
  });

  it("should set up the player and join as soon as the creation form launches", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({}),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    expect(getByTestId("mock-play")).toHaveTextContent("player-1");
    expect(socketEmit).toHaveBeenCalledWith(
      "join",
      {
        sessionUuid: expect.any(String),
        player: { name: "Alice", avatar: "losange-rose", teamUuid: "" },
      },
      expect.any(Function),
    );
  });

  it("should pause the player as soon as a challenger buzzes in", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    const pause = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({ pause }),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    (socketListeners["lockChallenge"] || []).forEach((listener) =>
      listener("player-1"),
    );

    expect(pause).toHaveBeenCalled();
  });

  it("should resume playback as soon as the challenger's answer is submitted (validated or invalidated)", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    const resume = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({ resume }),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    (socketListeners["challengerRelease"] || []).forEach((listener) =>
      listener([]),
    );

    expect(resume).toHaveBeenCalled();
  });

  const playing = (name) => ({
    paused: false,
    track_window: { current_track: { name, artists: [] } },
  });

  const countdowns = () =>
    socketEmit.mock.calls.filter(([event]) => event === "startCountdown");

  const emitted = (name) =>
    socketEmit.mock.calls.filter(([event]) => event === name);

  // What the server answers to revealAnswer.
  const revealNoWinner = () =>
    receive("noWinnerReveal", {
      track: { name: "Track 1" },
      suspense: { seconds: 2, elapsed: 0 },
    });

  const launchPlaying = async (player = {}) => {
    let onState;
    const controls = {
      nextTrack: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      ...player,
    };
    const rendered = launch({
      getPlayer: jest.fn().mockReturnValue(controls),
      setPlayerStateChangeCb: jest.fn((cb) => {
        onState = cb;
      }),
    });
    await startGame(rendered.getByTestId);
    act(() => onState(playing("Track 1")));
    Object.values(controls).forEach((mock) => mock.mockClear());

    return { ...rendered, ...controls, onState: (state) => onState(state) };
  };

  it("should reveal the answer of a track nobody found, then count down before the next one", async () => {
    const { getByTestId, nextTrack, pause } = await launchPlaying();

    fireEvent.click(getByTestId("mock-skip"));

    expect(pause).toHaveBeenCalledTimes(1);
    expect(emitted("revealAnswer")).toHaveLength(1);
    expect(countdowns()).toHaveLength(1);

    revealNoWinner();
    // Pressed again during "Et c’était…": the answer is not missed.
    fireEvent.click(getByTestId("mock-skip"));
    expect(countdowns()).toHaveLength(1);

    await act(() => jest.advanceTimersByTimeAsync(2000));
    fireEvent.click(getByTestId("mock-skip"));
    // A second press while counting down starts nothing.
    fireEvent.click(getByTestId("mock-skip"));

    expect(nextTrack).not.toHaveBeenCalled();
    expect(countdowns()).toHaveLength(2);
    expect(countdowns()[1][1]).toMatchObject({ seconds: 3, kind: "next" });

    await countDown();

    expect(nextTrack).toHaveBeenCalledTimes(1);
    expect(emitted("revealAnswer")).toHaveLength(1);
  });

  it("should count down at once on skip once someone found the track", async () => {
    const { getByTestId } = await launchPlaying();

    receive("challengeResult", { score: 1, winner: { uuid: "player-2" } });
    fireEvent.click(getByTestId("mock-skip"));

    expect(emitted("revealAnswer")).toHaveLength(0);
    expect(countdowns()).toHaveLength(2);
  });

  it("should stop the music when everyone answered wrong", async () => {
    const { pause } = await launchPlaying();

    revealNoWinner();

    expect(pause).toHaveBeenCalled();
  });

  it("should reveal the answer when a track runs into the next one, keeping the next one from the players", async () => {
    const { getByTestId, onState, pause, resume, nextTrack } =
      await launchPlaying();
    const announced = () => emitted("trackReady").map(([, data]) => data.track.name);

    act(() => onState(playing("Track 2")));

    expect(pause).toHaveBeenCalled();
    expect(emitted("revealAnswer")).toHaveLength(1);
    expect(countdowns()).toHaveLength(1);
    expect(announced()).toEqual(["Track 1"]);
    // Track 1 can't be played again: the player is on Track 2.
    expect(getByTestId("mock-play").dataset.canReplay).toBe("false");

    revealNoWinner();
    await act(() => jest.advanceTimersByTimeAsync(2000));
    fireEvent.click(getByTestId("mock-skip"));
    await countDown();

    expect(announced()).toEqual(["Track 1", "Track 2"]);
    expect(nextTrack).not.toHaveBeenCalled();
    expect(resume).toHaveBeenCalled();
    expect(getByTestId("mock-play").dataset.canReplay).toBe("true");
  });

  it("should count down as before when a track someone found runs into the next one", async () => {
    const { onState, resume } = await launchPlaying();
    receive("challengeResult", { score: 1, winner: { uuid: "player-2" } });

    act(() => onState(playing("Track 2")));

    expect(emitted("revealAnswer")).toHaveLength(0);
    expect(countdowns()[1][1]).toMatchObject({ kind: "next" });

    await countDown();

    expect(resume).toHaveBeenCalled();
  });

  it("should reveal the answer when the last track ends with nobody having found it", async () => {
    const { onState } = await launchPlaying();

    act(() => onState({ ...playing("Track 1"), paused: true, ended: true }));
    act(() => onState({ ...playing("Track 1"), paused: true, ended: true }));

    expect(emitted("revealAnswer")).toHaveLength(1);
    expect(countdowns()).toHaveLength(1);
  });

  it("should toggle playback from the game screen", async () => {
    const togglePlay = jest.fn();
    const { getByTestId } = launch({
      getPlayer: jest.fn().mockReturnValue({ togglePlay }),
    });
    await startGame(getByTestId);

    fireEvent.click(getByTestId("mock-toggle"));

    expect(togglePlay).toHaveBeenCalled();
  });

  describe("after a wrong answer", () => {
    // A player buzzed, which paused the music, then pressed "Rien": what the
    // server sends then.
    const answerWrong = ({ onState }) => {
      act(() => onState({ ...playing("Track 1"), paused: true }));
      receive("wrongAnswer", "player-2");
      receive("challengerRelease", []);
    };

    beforeEach(() => {
      // The page of the test before is only left after the mocks are cleared.
      jest.clearAllMocks();
      booingLeft.mockReturnValue(2100);
    });

    it("boos the player, then starts the music again once the booing is over", async () => {
      const game = await launchPlaying();
      const { getByTestId, resume } = game;

      answerWrong(game);

      expect(playBooing).toHaveBeenCalledTimes(1);
      expect(resume).not.toHaveBeenCalled();
      // The music is on its way: the host can still keep it paused.
      expect(getByTestId("mock-play").dataset.paused).toBe("false");

      await act(() => jest.advanceTimersByTimeAsync(2100));
      expect(resume).toHaveBeenCalledTimes(1);
    });

    it("starts the music again at once when the booing could not play", async () => {
      booingLeft.mockReturnValue(0);
      const game = await launchPlaying();

      answerWrong(game);
      const { resume } = game;

      expect(resume).toHaveBeenCalledTimes(1);
    });

    it("stops the booing and keeps the music off when another player buzzes", async () => {
      const game = await launchPlaying();
      const { resume } = game;

      answerWrong(game);
      receive("lockChallenge", "player-3");
      await act(() => jest.advanceTimersByTimeAsync(3000));

      expect(stopBooing).toHaveBeenCalled();
      expect(resume).not.toHaveBeenCalled();
    });

    it("keeps the music paused after the booing when the host pauses it", async () => {
      const game = await launchPlaying({ togglePlay: jest.fn() });
      const { getByTestId, resume, togglePlay } = game;

      answerWrong(game);
      expect(getByTestId("mock-play").dataset.paused).toBe("false");
      fireEvent.click(getByTestId("mock-toggle"));
      await act(() => jest.advanceTimersByTimeAsync(3000));

      expect(togglePlay).not.toHaveBeenCalled();
      expect(resume).not.toHaveBeenCalled();
      expect(getByTestId("mock-play").dataset.paused).toBe("true");
    });

    it("stops the booing when the host skips the track", async () => {
      const game = await launchPlaying();
      const { getByTestId, resume } = game;

      answerWrong(game);
      fireEvent.click(getByTestId("mock-skip"));
      await act(() => jest.advanceTimersByTimeAsync(3000));

      expect(stopBooing).toHaveBeenCalled();
      expect(resume).not.toHaveBeenCalled();
      expect(emitted("revealAnswer")).toHaveLength(1);
    });

    it("boos the last player too, and keeps the music off for the answer", async () => {
      const { resume } = await launchPlaying();

      receive("wrongAnswer", "player-2");
      revealNoWinner();
      await act(() => jest.advanceTimersByTimeAsync(3000));

      expect(playBooing).toHaveBeenCalledTimes(1);
      expect(stopBooing).not.toHaveBeenCalled();
      expect(resume).not.toHaveBeenCalled();
    });
  });

  it("should start the player with the tracks picked during configuration, not a saved playlist, and start playing immediately", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    const startPlayer = jest.fn().mockResolvedValue();
    const resume = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest
        .fn()
        .mockReturnValue({ resume, activateElement: jest.fn() }),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer,
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    await startGame(getByTestId);

    expect(socketEmit).toHaveBeenCalledWith("startCountdown", {
      sessionUuid: expect.any(String),
      seconds: 3,
      kind: "start",
    });
    expect(startPlayer).toHaveBeenCalledWith("device-1", [
      "uri:track-0",
      "uri:track-1",
    ]);
    // Apple Music's setQueue() never starts playback on its own (unlike
    // Spotify's play endpoint, which does) — resume() is what makes
    // playback start right away on both providers instead of requiring a
    // separate manual play click.
    expect(resume).toHaveBeenCalled();
  });

  it("should offer the dev-only track list debug tool outside of production", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({}),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId, findByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    const trigger = await findByTestId("track-list-debug-btn");
    expect(trigger.textContent).toContain("2 tracks");
    expect(getByTestId("track-list-debug-panel").textContent).toContain(
      "Take On Me",
    );
  });

  it("should ignore a stray player state change received before the session is started, and only announce the real track once it starts", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    let playerStateChangeCb;
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest
        .fn()
        .mockReturnValue({ activateElement: jest.fn(), pause: jest.fn() }),
      setPlayerStateChangeCb: jest.fn((cb) => {
        playerStateChangeCb = cb;
      }),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    // A stray state change before "Start the session" is clicked (e.g. the
    // SDK's own connect handshake) must not be mistaken for track 1.
    act(() => {
      playerStateChangeCb({
        paused: true,
        track_window: {
          current_track: { name: "Stray pre-session state", artists: [] },
        },
      });
    });

    expect(socketEmit).not.toHaveBeenCalledWith(
      "trackReady",
      expect.anything(),
    );

    await startGame(getByTestId);

    act(() => {
      playerStateChangeCb({
        paused: false,
        track_window: { current_track: { name: "Real track 1", artists: [] } },
      });
    });

    expect(socketEmit).toHaveBeenCalledWith(
      "trackReady",
      expect.objectContaining({
        track: expect.objectContaining({ name: "Real track 1" }),
      }),
    );
    expect(socketEmit).not.toHaveBeenCalledWith(
      "trackReady",
      expect.objectContaining({
        track: expect.objectContaining({ name: "Stray pre-session state" }),
      }),
    );
  });

  it("should pause the player when closing the session", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    const pause = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({ pause }),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    // A click would otherwise only close the settings hint.
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("mock-leave"));

    expect(pause).toHaveBeenCalled();
  });

  const launch = (musicProvider = {}, setTopBarAction = () => {}) => {
    getSelectedProvider.mockReturnValue("spotify");
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({}),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
      ...musicProvider,
    });

    const utils = render(
      <TopBarActionContext.Provider value={setTopBarAction}>
        <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
          <EverybodyPlaysHost />
        </MemoryRouter>
      </TopBarActionContext.Provider>,
    );

    fireEvent.click(utils.getByTestId("mock-launch-btn"));

    return utils;
  };

  it("should wait for the players before starting the game", async () => {
    const startPlayer = jest.fn().mockResolvedValue();
    const { getByTestId, getByRole, queryByRole } = launch({ startPlayer });

    expect(getByRole("heading", { name: "Inviter des joueurs" })).toBeTruthy();

    act(() =>
      socketListeners.challengersUpdate.forEach((listener) =>
        listener([{ uuid: "player-1", name: "Alice", avatar: "losange-rose" }]),
      ),
    );

    expect(getByRole("listitem")).toHaveTextContent("Alice (toi)");
    expect(startPlayer).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: "Escape" });

    jest.useFakeTimers();
    fireEvent.click(getByTestId("start-session-btn"));

    // The countdown is on every screen before the music starts.
    expect(queryByRole("heading", { name: "Inviter des joueurs" })).toBeNull();
    expect(getByTestId("mock-play")).toHaveAttribute("data-active", "true");
    expect(startPlayer).not.toHaveBeenCalled();

    await countDown();

    expect(startPlayer).toHaveBeenCalledWith("device-1", [
      "uri:track-0",
      "uri:track-1",
    ]);
    expect(queryByRole("heading", { name: "Inviter des joueurs" })).toBeNull();
  });

  it("should give the number of tracks after the theme, as saved in the settings", async () => {
    buildPlaylist.mockResolvedValue({ tracks: [] });
    let topBarAction;
    const { getByText, getByTestId } = launch(
      {},
      (action) => (topBarAction = action),
    );

    expect(getByText("Thème : 80s hits - 10 titres")).toBeTruthy();

    act(() => topBarAction.onClick());
    fireEvent.change(getByTestId("setting-totalTracks-input"), {
      target: { value: "12" },
    });
    await act(async () => {
      await topBarAction.onClick();
    });

    expect(getByText("Thème : 80s hits - 12 titres")).toBeTruthy();
  });

  it("should only warn before cancelling once someone else has joined", () => {
    getSelectedProvider.mockReturnValue("spotify");
    const pause = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({ pause }),
      setPlayerStateChangeCb: jest.fn(),
    });
    const setGame = jest.fn();
    const { getByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <CancellableGameContext.Provider value={setGame}>
          <EverybodyPlaysHost />
        </CancellableGameContext.Provider>
      </MemoryRouter>,
    );
    const join = (players) =>
      act(() =>
        socketListeners.challengersUpdate.forEach((listener) =>
          listener(players),
        ),
      );

    fireEvent.click(getByTestId("mock-launch-btn"));
    join([{ uuid: "player-1", name: "Alice", avatar: "losange-rose" }]);

    expect(setGame.mock.lastCall[0].needsConfirm).toBe(false);

    join([
      { uuid: "player-1", name: "Alice", avatar: "losange-rose" },
      { uuid: "player-2", name: "Bob", avatar: "losange-rose" },
    ]);

    expect(setGame.mock.lastCall[0].needsConfirm).toBe(true);

    act(() => setGame.mock.lastCall[0].cancel());

    expect(pause).toHaveBeenCalled();
    expect(socketEmit).toHaveBeenCalledWith("closeSession", {
      sessionUuid: "session-uuid-test",
    });
  });

  const receive = (event, payload) =>
    act(() => socketListeners[event].forEach((listener) => listener(payload)));

  it("should unlock the sound as the host starts the game, not before", async () => {
    const { getByTestId } = launch();
    expect(getAudioContext).not.toHaveBeenCalled();

    jest.useFakeTimers();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    // Within the press itself: the browser refuses it any later.
    expect(getAudioContext).toHaveBeenCalled();
    await countDown();
  });

  it("should play the buzzes of the others, and the host's own only once", async () => {
    const { getByTestId } = launch();
    await startGame(getByTestId);

    receive("lockChallenge", "player-2");
    expect(playScratch).toHaveBeenCalledTimes(1);

    fireEvent.click(getByTestId("mock-buzz"));
    expect(playScratch).toHaveBeenCalledTimes(2);
    receive("lockChallenge", "player-1");
    expect(playScratch).toHaveBeenCalledTimes(2);
  });

  it("should applaud once whoever scores", async () => {
    const { getByTestId } = launch();
    await startGame(getByTestId);

    receive("challengeResult", { score: 0.5, track: {} });

    expect(playApplause).toHaveBeenCalledTimes(1);
  });

  it("should say the player is not ready rather than start", () => {
    const { getByTestId, getByRole } = launch({ setupPlayer: jest.fn() });

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    expect(getByRole("alert")).toHaveTextContent("Le lecteur se connecte");
  });

  it("should open the settings from the top bar button, and save them when it closes the panel", async () => {
    let topBarAction;
    getSelectedProvider.mockReturnValue("spotify");
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({}),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId } = render(
      <TopBarActionContext.Provider value={(action) => (topBarAction = action)}>
        <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
          <EverybodyPlaysHost />
        </MemoryRouter>
      </TopBarActionContext.Provider>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    expect(topBarAction).toMatchObject({
      icon: "settings",
      label: "Réglages de la partie",
    });

    act(() => topBarAction.onClick());

    expect(topBarAction).toMatchObject({ icon: "close" });

    fireEvent.change(getByTestId("setting-timerSeconds-input"), {
      target: { value: "8" },
    });
    fireEvent.click(getByTestId("setting-acceptsPartialAnswer-switch"));

    await act(async () => {
      await topBarAction.onClick();
    });

    expect(socketEmit).toHaveBeenCalledWith("updateSettings", {
      sessionUuid: "session-uuid-test",
      totalTracks: 10,
      timerSeconds: 8,
      cooldownSeconds: 2,
      almostPoints: 0,
      fullPoints: 1,
    });
    expect(topBarAction).toMatchObject({ icon: "settings" });
  });

  it("should accept the title or the artist alone until the host switches it off", async () => {
    let topBarAction;
    const { getByRole } = launch({}, (action) => (topBarAction = action));
    const partialAnswer = () =>
      getByRole("switch", {
        name: "Les joueurs peuvent donner le titre ou l’artiste",
      });
    // Opens the panel, flips the switch and closes it, which saves.
    const flip = async () => {
      act(() => topBarAction.onClick());
      fireEvent.click(partialAnswer());
      await act(async () => {
        await topBarAction.onClick();
      });
    };
    const saved = () =>
      socketEmit.mock.calls
        .filter(([event]) => event === "updateSettings")
        .map(([, settings]) => settings.almostPoints);

    expect(partialAnswer()).toBeChecked();

    await flip();
    expect(partialAnswer()).not.toBeChecked();

    await flip();
    expect(partialAnswer()).toBeChecked();
    expect(saved()).toEqual([0, 0.5]);
  });

  it("should keep the settings open while a value is wrong", async () => {
    let topBarAction;
    getSelectedProvider.mockReturnValue("spotify");
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({}),
      setPlayerStateChangeCb: jest.fn(),
    });

    const { getByText, getByTestId } = render(
      <TopBarActionContext.Provider value={(action) => (topBarAction = action)}>
        <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
          <EverybodyPlaysHost />
        </MemoryRouter>
      </TopBarActionContext.Provider>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));
    act(() => topBarAction.onClick());
    fireEvent.change(getByTestId("setting-totalTracks-input"), {
      target: { value: "2" },
    });

    await act(async () => {
      await topBarAction.onClick();
    });

    expect(getByText(/Entre 5 et 60/)).toBeTruthy();
    expect(topBarAction).toMatchObject({ icon: "close" });
    expect(socketEmit).not.toHaveBeenCalledWith(
      "updateSettings",
      expect.anything(),
    );
  });

  it("should close the hint on a click outside it, without reaching what is under it", () => {
    const { getByText, queryByText, getByTestId } = launch();
    const onUnderClick = jest.fn();
    getByTestId("start-session-btn").addEventListener("click", onUnderClick);

    expect(getByText(HINT)).toBeTruthy();

    fireEvent.click(getByTestId("start-session-btn"));

    expect(queryByText(HINT)).toBeNull();
    expect(onUnderClick).not.toHaveBeenCalled();
  });

  it("should close the hint with its button, without opening the settings", () => {
    let topBarAction;
    const { getByText, queryByText } = launch({}, (action) => {
      topBarAction = action;
    });

    fireEvent.click(getByText(/C’est compris/));

    expect(queryByText(HINT)).toBeNull();
    expect(topBarAction).toMatchObject({ icon: "settings" });
  });

  it.each([
    [
      "its button",
      ({ getByText }) => fireEvent.click(getByText(/C’est compris/)),
    ],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["a click outside", () => fireEvent.click(document.body)],
    ["the settings button", (_, topBarAction) => topBarAction.onClick()],
  ])("should not show the hint again once closed with %s", (_, close) => {
    let topBarAction;
    const first = launch({}, (action) => {
      topBarAction = action;
    });
    expect(first.getByText(HINT)).toBeTruthy();

    act(() => {
      close(first, topBarAction);
    });
    first.unmount();

    expect(launch().queryByText(HINT)).toBeNull();
  });

  it("should still show the hint once the one on the music source is closed", () => {
    localStorage.setItem("providerHintSeen", "true");

    expect(launch().getByText(HINT)).toBeTruthy();
  });
});
