import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ToastProvider } from "@components/Toast/Toast";
import { SpotifyContext } from "@contexts/Spotify";
import { ThemeTracks } from "@pages/Backstage/ThemeTracks";
import { themesApi } from "@pages/Backstage/themesApi";

jest.mock("@pages/Backstage/themesApi", () => ({
  themesApi: { searchMusic: jest.fn() },
}));

const FREAK = {
  id: "1",
  title: "Le Freak",
  performers: ["Chic"],
  year: 1978,
};
const LUCKY = {
  title: "Get Lucky",
  performers: ["Daft Punk"],
  year: 2013,
};
const found = (name, artist) => ({
  items: [{ id: name, uri: `uri:${name}`, name, artists: [{ name: artist }] }],
});

let stateChange;
const player = { togglePlay: jest.fn(), pause: jest.fn(), resume: jest.fn() };

const spotify = () => ({
  isAuthenticated: true,
  login: jest.fn().mockResolvedValue(true),
  setupPlayer: jest.fn((ready) => ready("device")),
  getPlayer: () => player,
  setPlayerStateChangeCb: jest.fn((cb) => {
    stateChange = cb;
  }),
  startPlayer: jest.fn().mockResolvedValue(),
  searchPageSize: 10,
  search: jest.fn(async (terms) =>
    terms.startsWith("Le Freak")
      ? found("Le Freak", "Chic")
      : found("Get Lucky", "Daft Punk")
  ),
});

const onUpdate = jest.fn().mockResolvedValue(true);

const renderTracks = (musicProvider, track = FREAK) =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={["/backstage/themes/1"]}>
        <SpotifyContext.Provider value={musicProvider}>
          <ThemeTracks
            tracks={[track]}
            onAdd={jest.fn()}
            onRemove={jest.fn()}
            onUpdate={onUpdate}
          />
        </SpotifyContext.Provider>
      </MemoryRouter>
    </ToastProvider>
  );

const button = (name) => screen.getByRole("button", { name });

describe("ThemeTracks preview", () => {
  beforeAll(() => {
    // jsdom has <dialog> but not its modal methods.
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
  });

  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    sessionStorage.setItem("musicProvider", "spotify");
  });

  it("offers to connect a source, with the buttons disabled until then", () => {
    sessionStorage.clear();
    renderTracks(spotify());

    expect(screen.getByTestId("select-spotify-btn")).toBeVisible();
    expect(button("Play Le Freak by Chic")).toBeDisabled();
  });

  it("plays, pauses and resumes a theme's track", async () => {
    const musicProvider = spotify();
    renderTracks(musicProvider);

    await waitFor(() =>
      expect(button("Play Le Freak by Chic")).toBeEnabled()
    );
    fireEvent.click(button("Play Le Freak by Chic"));

    await waitFor(() => button("Pause Le Freak by Chic"));
    expect(musicProvider.startPlayer).toHaveBeenCalledWith("device", [
      "uri:Le Freak",
    ]);

    fireEvent.click(button("Pause Le Freak by Chic"));
    expect(player.togglePlay).toHaveBeenCalled();

    act(() => stateChange({ paused: true }));
    expect(button("Play Le Freak by Chic")).toBeVisible();
  });

  it("plays a search result, one track at a time", async () => {
    themesApi.searchMusic.mockResolvedValue([LUCKY]);
    renderTracks(spotify());

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "lucky" },
    });
    fireEvent.click(button("Search"));
    await screen.findByRole("button", { name: "Play Get Lucky by Daft Punk" });

    fireEvent.click(button("Play Le Freak by Chic"));
    await waitFor(() => button("Pause Le Freak by Chic"));
    fireEvent.click(button("Play Get Lucky by Daft Punk"));

    await waitFor(() => button("Pause Get Lucky by Daft Punk"));
    expect(button("Play Le Freak by Chic")).toBeVisible();
    expect(player.pause).toHaveBeenCalled();
  });

  it("says when the provider doesn't have the track", async () => {
    const musicProvider = spotify();
    musicProvider.search.mockResolvedValue({ items: [] });
    renderTracks(musicProvider);

    fireEvent.click(button("Play Le Freak by Chic"));

    expect(
      await screen.findByText("Le Freak wasn't found on Spotify")
    ).toBeVisible();
    expect(musicProvider.startPlayer).not.toHaveBeenCalled();
  });

  it("plays the validated audio without searching", async () => {
    const musicProvider = {
      ...spotify(),
      id: "spotify",
      getTrack: jest.fn().mockResolvedValue({ uri: "uri:validated" }),
    };
    renderTracks(musicProvider, { ...FREAK, audioIds: { spotify: "abc" } });

    fireEvent.click(button("Play Le Freak by Chic"));

    await waitFor(() => button("Pause Le Freak by Chic"));
    expect(musicProvider.getTrack).toHaveBeenCalledWith("abc");
    expect(musicProvider.search).not.toHaveBeenCalled();
    expect(musicProvider.startPlayer).toHaveBeenCalledWith("device", [
      "uri:validated",
    ]);
  });

  it("shows the validated audio and plays it from the provider's icon", async () => {
    const musicProvider = {
      ...spotify(),
      id: "spotify",
      getTrack: jest.fn().mockResolvedValue({ uri: "uri:validated" }),
    };
    renderTracks(musicProvider, { ...FREAK, audioIds: { spotify: "abc" } });

    expect(
      screen.getByRole("img", { name: "No Apple Music audio" })
    ).toBeVisible();
    await waitFor(() =>
      expect(button("Play Le Freak by Chic")).toBeEnabled()
    );
    fireEvent.click(button("Play the Spotify audio of Le Freak"));

    await waitFor(() => button("Pause the Spotify audio of Le Freak"));
    expect(musicProvider.startPlayer).toHaveBeenCalledWith("device", [
      "uri:validated",
    ]);
  });

  it("asks to connect the other provider before playing its audio", () => {
    const musicProvider = spotify();
    renderTracks(musicProvider, { ...FREAK, audioIds: { appleMusic: "42" } });

    fireEvent.click(button("Play the Apple Music audio of Le Freak"));

    expect(
      screen.getByText("Connect Apple Music to listen to this audio")
    ).toBeVisible();
    expect(musicProvider.startPlayer).not.toHaveBeenCalled();
  });

  it("shows the same icons in the edit dialog", async () => {
    renderTracks(spotify(), { ...FREAK, audioIds: { spotify: "abc" } });

    fireEvent.click(button("Edit Le Freak"));
    const dialog = within(screen.getByRole("dialog", { name: "Edit track" }));

    expect(
      dialog.getByRole("button", { name: "Play the Spotify audio of Le Freak" })
    ).toBeVisible();
    expect(
      dialog.getByRole("img", { name: "No Apple Music audio" })
    ).toBeVisible();
  });

  it("edits a track's names", async () => {
    renderTracks(spotify());

    fireEvent.click(button("Edit Le Freak"));
    const dialog = within(screen.getByRole("dialog", { name: "Edit track" }));
    fireEvent.change(dialog.getByLabelText("Title"), {
      target: { value: "Le Freak (C'est Chic)" },
    });
    fireEvent.change(dialog.getByLabelText("Performers, one per line"), {
      target: { value: "Chic\n\nNile Rodgers" },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(FREAK, {
        title: "Le Freak (C'est Chic)",
        performers: ["Chic", "Nile Rodgers"],
      })
    );
  });

  it("validates the audio picked among the provider's results", async () => {
    renderTracks(spotify());

    fireEvent.click(button("Edit Le Freak"));
    fireEvent.click(button("Search Spotify"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Use Le Freak by Chic" })
    );

    expect(onUpdate).toHaveBeenCalledWith(FREAK, {
      audioIds: { spotify: "Le Freak" },
    });
  });

  it("stops the music when the screen is left", async () => {
    const { unmount } = renderTracks(spotify());

    fireEvent.click(button("Play Le Freak by Chic"));
    await waitFor(() => button("Pause Le Freak by Chic"));
    unmount();

    expect(player.pause).toHaveBeenCalled();
  });
});
