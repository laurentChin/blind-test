import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";

import App from "@/App";
import { useCancellableGame } from "@contexts/TopBarAction";
import { SPLASHSCREEN_DURATION } from "@/hooks/useSplashscreen";

const mockCancel = jest.fn();
let mockNeedsConfirm;

// The screen hosting a game is stood in for: only what it tells its layout
// matters here.
jest.mock("@pages/Master/Master", () => ({
  Master: () => {
    useCancellableGame({
      enabled: true,
      needsConfirm: mockNeedsConfirm,
      onCancel: mockCancel,
    });

    return <p>the game</p>;
  },
}));
jest.mock("@pages/CreateSession/CreateSession", () => ({
  CreateSession: () => {
    const { state } = jest.requireActual("react-router-dom").useLocation();

    return (
      <>
        <p>the start</p>
        {state?.changeProvider && <p>changing the source</p>}
      </>
    );
  },
}));
jest.mock("@pages/EverybodyPlays/EverybodyPlaysHost", () => ({
  EverybodyPlaysHost: () => null,
}));
jest.mock("@pages/Session/Session", () => ({ Session: () => null }));
jest.mock("@pages/Board/Board", () => ({ Board: () => null }));

const logo = () =>
  screen.getByRole("link", { name: "C-KOI, revenir au début de la création" });

const source = () => screen.getByRole("button", { name: "Spotify Connecté" });

const open = (needsConfirm) => {
  mockNeedsConfirm = needsConfirm;
  window.history.pushState({}, "", "/create-session/classic");
  render(<App />);
  act(() => jest.advanceTimersByTime(SPLASHSCREEN_DURATION));
  act(() => jest.runOnlyPendingTimers());
};

describe("leaving a game by the top bar", () => {
  beforeEach(() => {
    sessionStorage.setItem("musicProvider", "spotify");
    jest.useFakeTimers();
    mockCancel.mockClear();
  });

  afterEach(() => jest.useRealTimers());

  it("goes back to the start at once when nothing would be lost", () => {
    open(false);

    fireEvent.click(logo());

    expect(screen.getByText("the start")).toBeInTheDocument();
    expect(mockCancel).toHaveBeenCalledTimes(1);
  });

  it("warns that the game under way will be stopped", () => {
    open(true);

    fireEvent.click(logo());

    expect(
      screen.getByRole("dialog", { name: /^Stopper la partie\s\?$/ }),
    ).toHaveTextContent("La partie en cours sera stoppée pour tous les joueurs.");
    expect(screen.getByText("the game")).toBeInTheDocument();
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it("keeps the game going when the warning is dismissed", () => {
    open(true);
    fireEvent.click(logo());

    fireEvent.click(
      screen.getByRole("button", { name: "Continuer la partie" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("the game")).toBeInTheDocument();
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it("cancels the game and goes back to the start once confirmed", () => {
    open(true);
    fireEvent.click(logo());

    fireEvent.click(screen.getByRole("button", { name: "Stopper la partie" }));

    expect(screen.getByText("the start")).toBeInTheDocument();
    expect(mockCancel).toHaveBeenCalledTimes(1);
  });

  it("changes the music source at once when nothing would be lost", () => {
    open(false);

    fireEvent.click(source());

    expect(screen.getByText("changing the source")).toBeInTheDocument();
  });

  it("warns before the music source takes the host out of a game", () => {
    open(true);

    fireEvent.click(source());

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("the game")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Stopper la partie" }));

    expect(screen.getByText("changing the source")).toBeInTheDocument();
    expect(mockCancel).toHaveBeenCalledTimes(1);
  });
});
