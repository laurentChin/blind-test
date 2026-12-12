import React from "react";
import { render, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import {
  CancellableGameContext,
  TopBarActionContext,
} from "@contexts/TopBarAction";
import { EverybodyPlaysHost } from "@pages/EverybodyPlays/EverybodyPlaysHost";
import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";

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
  // eslint-disable-next-line react/prop-types
  Play: ({ player }) => <div data-testid="mock-play">{player.uuid}</div>,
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

describe("<EverybodyPlaysHost />", () => {
  beforeEach(() => {
    sessionStorage.clear();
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
  });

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

  it("should advance to the next track when startNewChallenge is received (playback stays paused through the timeout and the answer reveal, resuming only once a score is submitted)", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    const nextTrack = jest.fn();
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest.fn().mockReturnValue({ nextTrack }),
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

    (socketListeners["startNewChallenge"] || []).forEach((listener) =>
      listener(),
    );

    expect(nextTrack).toHaveBeenCalled();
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

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    await waitFor(() =>
      expect(startPlayer).toHaveBeenCalledWith("device-1", [
        "uri:track-0",
        "uri:track-1",
      ]),
    );
    // Apple Music's setQueue() never starts playback on its own (unlike
    // Spotify's play endpoint, which does) — resume() is what makes
    // playback start right away on both providers instead of requiring a
    // separate manual play click.
    await waitFor(() => expect(resume).toHaveBeenCalled());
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

  it("should hide the 'Skip' button once the last track is up, keeping the play/pause toggle", async () => {
    getSelectedProvider.mockReturnValue("spotify");
    socketEmit = jest.fn((event, data, callback) => {
      if (event === "join" && callback) {
        callback({
          player: { uuid: "player-1", avatar: "losange-rose" },
          challengers: [],
          totalTracks: 2,
          playedCount: 1,
        });
      }
    });
    useMusicProvider.mockReturnValue({
      isAuthenticated: true,
      login: jest.fn().mockResolvedValue(),
      setupPlayer: jest.fn((cb) => cb("device-1")),
      getPlayer: jest
        .fn()
        .mockReturnValue({ activateElement: jest.fn(), pause: jest.fn() }),
      setPlayerStateChangeCb: jest.fn(),
      startPlayer: jest.fn().mockResolvedValue(),
    });

    const { getByTestId, queryByTestId } = render(
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
    );

    fireEvent.click(getByTestId("mock-launch-btn"));

    await waitFor(() => expect(getByTestId("mock-play")).toBeInTheDocument());

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    await waitFor(() =>
      expect(getByTestId("skip-track-btn")).toBeInTheDocument(),
    );

    act(() => {
      (socketListeners["trackReady"] || []).forEach((listener) =>
        listener({ playedCount: 2, totalTracks: 2 }),
      );
    });

    await waitFor(() => expect(queryByTestId("skip-track-btn")).toBeFalsy());
    expect(getByTestId("toggle-play-pause-btn")).toBeInTheDocument();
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

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    await waitFor(() =>
      expect(getByTestId("skip-track-btn")).toBeInTheDocument(),
    );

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

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("close-session-btn"));
    fireEvent.click(getByTestId("close-session-btn"));

    expect(pause).toHaveBeenCalled();
  });

  const launch = (musicProvider = {}) => {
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
      <MemoryRouter initialEntries={["/create-session/everybody-plays"]}>
        <EverybodyPlaysHost />
      </MemoryRouter>,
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

    await act(async () => {
      fireEvent.click(getByTestId("start-session-btn"));
    });

    expect(startPlayer).toHaveBeenCalledWith("device-1", [
      "uri:track-0",
      "uri:track-1",
    ]);
    expect(queryByRole("heading", { name: "Inviter des joueurs" })).toBeNull();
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

  it("should say the player is not ready rather than start", () => {
    const { getByTestId, getByRole } = launch({ setupPlayer: jest.fn() });

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(getByTestId("start-session-btn"));

    expect(getByRole("alert")).toHaveTextContent("Le lecteur se connecte");
  });

  it("should open the settings from the hint, and save them when the top bar button closes the panel", async () => {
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

    const { getByText, getByTestId } = render(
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

    fireEvent.click(getByText("Découvrir les réglages"));

    expect(topBarAction).toMatchObject({ icon: "close" });

    fireEvent.change(getByTestId("setting-timerSeconds-input"), {
      target: { value: "8" },
    });
    fireEvent.click(getByTestId("setting-mustFindBoth-switch"));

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
    fireEvent.click(getByText("Découvrir les réglages"));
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

    expect(getByText("Découvrir les réglages")).toBeTruthy();

    fireEvent.click(getByTestId("start-session-btn"));

    expect(queryByText("Découvrir les réglages")).toBeNull();
    expect(onUnderClick).not.toHaveBeenCalled();
  });
});
