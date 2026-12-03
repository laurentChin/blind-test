import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { useNavigate } from "react-router-dom";

import { CreateSession } from "@pages/CreateSession/CreateSession";
import { useMusicProvider } from "@contexts/MusicProvider";

jest.mock("react-router-dom", () => ({
  useNavigate: jest.fn(),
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
    mockAuth(false);
  });

  afterEach(() => {
    jest.clearAllMocks();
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

  it("flies the logo into the configuration screen's top bar", () => {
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

  it("goes back to the source step, and on with the connected source", () => {
    mockAuth(true);
    render(<CreateSession />);

    fireEvent.click(screen.getByRole("button", { name: "Changer de source" }));
    expect(screen.getByTestId("mock-provider-select")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("mock-provider-connected"));
    expect(roleHeading()).toBeInTheDocument();
  });
});
