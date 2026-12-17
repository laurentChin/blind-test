import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { useLocation, useNavigate } from "react-router-dom";

import { CreateSession } from "@pages/CreateSession/CreateSession";
import { useMusicProvider } from "@contexts/MusicProvider";
import { TopBarShownContext } from "@contexts/TopBarAction";

jest.mock("react-router-dom", () => ({
  useNavigate: jest.fn(),
  useLocation: jest.fn(),
}));

jest.mock("@contexts/MusicProvider", () => ({
  getSelectedProvider: jest.fn().mockReturnValue(""),
  useMusicProvider: jest.fn(),
}));

jest.mock("@components/ProviderSelect/ProviderSelect", () => ({
  // eslint-disable-next-line react/prop-types
  ProviderSelect: ({ setProvider, onConnected }) => (
    <>
      <button
        type="button"
        data-testid="mock-provider-select"
        onClick={() => setProvider("spotify")}
      >
        provider
      </button>
      <button
        type="button"
        data-testid="mock-provider-connected"
        onClick={onConnected}
      >
        connected
      </button>
    </>
  ),
}));

const mockAuth = (isAuthenticated) =>
  useMusicProvider.mockReturnValue({
    isAuthenticated,
    login: jest.fn().mockResolvedValue(isAuthenticated),
  });

const roleHeading = () =>
  screen.queryByRole("heading", { level: 1, name: /Quel sera ton rôle/ });

describe("<CreateSession />", () => {
  const navigate = jest.fn();

  beforeEach(() => {
    useNavigate.mockReturnValue(navigate);
    useLocation.mockReturnValue({ key: "a", state: null });
    localStorage.setItem("providerHintSeen", "true");
    mockAuth(false);
  });

  afterEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
  });

  it("asks for a music source first", () => {
    render(<CreateSession />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Connecte une source musicale",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("mock-provider-select")).toBeInTheDocument();
    expect(roleHeading()).not.toBeInTheDocument();
  });

  it("marks its logo as where the splash screen's lands", () => {
    const { container } = render(<CreateSession />);

    expect(
      container.querySelector("[data-splash-logo-target]"),
    ).toContainElement(screen.getByRole("img", { name: "C-KOI" }));
  });

  it("asks for a role once the source is connected", () => {
    mockAuth(true);

    render(<CreateSession />);

    expect(roleHeading()).toBeInTheDocument();
    expect(
      screen.queryByTestId("mock-provider-select"),
    ).not.toBeInTheDocument();
  });

  it("goes on to configure the game mode of the chosen role", () => {
    mockAuth(true);
    render(<CreateSession />);

    fireEvent.click(screen.getByTestId("select-player-role-btn"));

    expect(navigate).toHaveBeenCalledWith("/create-session/everybody-plays");
  });

  it("swaps the page in a transition that keeps the top bar still", () => {
    mockAuth(true);
    document.startViewTransition = jest.fn((callback) => {
      expect(document.documentElement.dataset.viewTransition).toBe("top-bar");
      callback();
      return { finished: Promise.resolve() };
    });
    render(<CreateSession />);

    fireEvent.click(screen.getByTestId("select-host-role-btn"));

    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith("/create-session/classic");

    delete document.startViewTransition;
  });

  it("has no button to change the source: the top bar does it", () => {
    mockAuth(true);
    render(<CreateSession />);

    expect(
      screen.queryByRole("button", { name: "Changer de source" }),
    ).toBeNull();
  });

  it("goes back to the source step when the top bar asks, and on with the connected source", () => {
    mockAuth(true);
    useLocation.mockReturnValue({ key: "b", state: { changeProvider: true } });
    render(<CreateSession />);

    expect(screen.getByTestId("mock-provider-select")).toBeInTheDocument();
    // The request is consumed, so a reload does not repeat it.
    expect(navigate).toHaveBeenCalledWith(".", { replace: true, state: null });

    fireEvent.click(screen.getByTestId("mock-provider-connected"));
    expect(roleHeading()).toBeInTheDocument();
  });

  describe("hint on the music source", () => {
    beforeEach(() => localStorage.clear());

    it("shows only once, pointing at the music source of the top bar", () => {
      mockAuth(true);
      const { unmount } = render(<CreateSession />);

      expect(screen.getByText(/pour changer de source/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /C’est compris/ }));

      expect(screen.queryByText(/pour changer de source/i)).toBeNull();

      unmount();
      render(<CreateSession />);

      expect(screen.queryByText(/pour changer de source/i)).toBeNull();
    });

    it("does not come back in a new tab once closed with Escape", () => {
      mockAuth(true);
      const { unmount } = render(<CreateSession />);

      fireEvent.keyDown(document, { key: "Escape" });
      unmount();
      sessionStorage.clear();
      render(<CreateSession />);

      expect(screen.queryByText(/pour changer de source/i)).toBeNull();
    });

    it("still shows once the hint on the settings is closed", () => {
      localStorage.setItem("settingsHintSeen", "true");
      mockAuth(true);
      render(<CreateSession />);

      expect(screen.getByText(/pour changer de source/i)).toBeInTheDocument();
    });

    it("does not show on the source step", () => {
      mockAuth(false);
      render(<CreateSession />);

      expect(screen.queryByText(/pour changer de source/i)).toBeNull();
    });
  });

  describe("top bar", () => {
    const renderWithBar = () => {
      const setShown = jest.fn();

      render(
        <TopBarShownContext.Provider value={setShown}>
          <CreateSession />
        </TopBarShownContext.Provider>,
      );

      return setShown;
    };

    it("asks for the top bar once a source is connected, in place of the big logo", () => {
      mockAuth(true);
      const setShown = renderWithBar();

      expect(setShown).toHaveBeenLastCalledWith(true);
      expect(document.querySelector(".create-session-logo")).toBeNull();
    });

    it("keeps the big logo, with no top bar, on the source step", () => {
      mockAuth(false);
      const setShown = renderWithBar();

      expect(setShown).toHaveBeenLastCalledWith(false);
      expect(document.querySelector(".create-session-logo")).not.toBeNull();
    });
  });
});
