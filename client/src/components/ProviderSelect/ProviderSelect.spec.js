import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { ProviderSelect } from "@components/ProviderSelect/ProviderSelect";
import { MUSIC_PROVIDERS, setSelectedProvider } from "@contexts/MusicProvider";

jest.mock("@contexts/MusicProvider", () => ({
  MUSIC_PROVIDERS: { SPOTIFY: "spotify", APPLE_MUSIC: "appleMusic" },
  setSelectedProvider: jest.fn(),
}));

jest.mock("@contexts/AppleMusic", () => ({ preload: jest.fn() }));

const renderSelect = (props) => {
  const setProvider = jest.fn();
  const onConnected = jest.fn();
  render(
    <ProviderSelect
      provider=""
      setProvider={setProvider}
      isAuthenticated={false}
      onConnected={onConnected}
      {...props}
    />,
  );

  return { setProvider, onConnected };
};

describe("<ProviderSelect />", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("offers only the providers the app can play from", () => {
    renderSelect();

    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Spotify",
      "Apple Music",
    ]);
  });

  it("selects Spotify on click", () => {
    const { setProvider } = renderSelect();

    fireEvent.click(screen.getByTestId("select-spotify-btn"));

    expect(setSelectedProvider).toHaveBeenCalledWith(MUSIC_PROVIDERS.SPOTIFY);
    expect(setProvider).toHaveBeenCalledWith(MUSIC_PROVIDERS.SPOTIFY);
  });

  it("selects Apple Music on click", () => {
    const { setProvider } = renderSelect();

    fireEvent.click(screen.getByTestId("select-apple-music-btn"));

    expect(setSelectedProvider).toHaveBeenCalledWith(
      MUSIC_PROVIDERS.APPLE_MUSIC,
    );
    expect(setProvider).toHaveBeenCalledWith(MUSIC_PROVIDERS.APPLE_MUSIC);
  });

  it("marks the selected provider as pressed", () => {
    renderSelect({ provider: MUSIC_PROVIDERS.SPOTIFY });

    expect(screen.getByTestId("select-spotify-btn")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("select-apple-music-btn")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("lets a selected, not-yet-authenticated provider go on second click", () => {
    const { setProvider, onConnected } = renderSelect({
      provider: MUSIC_PROVIDERS.SPOTIFY,
    });

    fireEvent.click(screen.getByTestId("select-spotify-btn"));

    expect(setSelectedProvider).toHaveBeenCalledWith("");
    expect(setProvider).toHaveBeenCalledWith("");
    expect(onConnected).not.toHaveBeenCalled();
  });

  it("goes on with the connected provider when it is picked again", () => {
    const { setProvider, onConnected } = renderSelect({
      provider: MUSIC_PROVIDERS.SPOTIFY,
      isAuthenticated: true,
    });

    fireEvent.click(screen.getByTestId("select-spotify-btn"));

    expect(onConnected).toHaveBeenCalledTimes(1);
    expect(setProvider).not.toHaveBeenCalled();
  });

  it("switches to the other provider, connected or not", () => {
    const { setProvider } = renderSelect({
      provider: MUSIC_PROVIDERS.SPOTIFY,
      isAuthenticated: true,
    });

    fireEvent.click(screen.getByTestId("select-apple-music-btn"));

    expect(setSelectedProvider).toHaveBeenCalledWith(
      MUSIC_PROVIDERS.APPLE_MUSIC,
    );
    expect(setProvider).toHaveBeenCalledWith(MUSIC_PROVIDERS.APPLE_MUSIC);
  });
});
