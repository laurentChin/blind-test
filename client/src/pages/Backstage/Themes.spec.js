import React from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { ToastProvider } from "@components/Toast/Toast";
import { Themes } from "@pages/Backstage/Themes";
import { Theme } from "@pages/Backstage/Theme";
import { themesApi } from "@pages/Backstage/themesApi";

jest.mock("@pages/Backstage/themesApi", () => ({
  themesApi: {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    addTrack: jest.fn(),
    removeTrack: jest.fn(),
    searchMusic: jest.fn(),
  },
}));

const THEME = {
  id: "7f1c2d1e-0000-4000-8000-000000000001",
  name: "Disco",
  illustration: null,
  authorEmail: "admin@example.test",
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-02T10:00:00Z",
  tracks: [
    {
      id: "7f1c2d1e-0000-4000-8000-000000000002",
      title: "Le Freak",
      performers: ["Chic"],
      year: 1978,
    },
  ],
};

const GET_LUCKY = {
  title: "Get Lucky",
  performers: ["Daft Punk", "Pharrell Williams"],
  year: 2013,
  album: "Random Access Memories",
  artwork: "https://example.test/120x120bb.jpg",
};

const renderAt = (path) =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/backstage/themes" element={<Themes />} />
          <Route path="/backstage/themes/new" element={<Theme />} />
          <Route path="/backstage/themes/:id" element={<Theme />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );

describe("Themes", () => {
  beforeAll(() => {
    // jsdom has <dialog> but not its modal methods.
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
  });

  beforeEach(() => {
    jest.clearAllMocks();
    themesApi.get.mockResolvedValue(THEME);
  });

  it("lists the themes with their number of tracks", async () => {
    themesApi.list.mockResolvedValue([{ ...THEME, trackCount: 1 }]);
    renderAt("/backstage/themes");

    const link = await screen.findByRole("link", { name: /Disco/ });

    expect(link).toHaveAttribute("href", `/backstage/themes/${THEME.id}`);
    expect(link).toHaveTextContent("1 track");
  });

  it("flags the highlighted and locked themes", async () => {
    themesApi.list.mockResolvedValue([
      { ...THEME, trackCount: 1, highlighted: true, locked: true },
      { ...THEME, id: "other", name: "Rock", trackCount: 0 },
    ]);
    renderAt("/backstage/themes");

    const flagged = await screen.findByRole("link", { name: /Disco/ });
    const plain = screen.getByRole("link", { name: /Rock/ });

    expect(
      within(flagged).getByRole("img", { name: "Highlighted" }),
    ).toBeVisible();
    expect(within(flagged).getByRole("img", { name: "Locked" })).toBeVisible();
    expect(
      within(plain).queryByRole("img", { name: /Highlighted|Locked/ }),
    ).toBeNull();
  });

  it("creates a theme from an empty form, without a Delete button", async () => {
    themesApi.list.mockResolvedValue([]);
    themesApi.create.mockResolvedValue(THEME);
    renderAt("/backstage/themes");

    fireEvent.click(await screen.findByRole("link", { name: "New theme" }));

    expect(screen.getByRole("heading", { name: "New theme" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Disco" },
    });
    expect(screen.getByRole("radio", { name: "Default" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Disco" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("heading", { name: "Disco" })).toBeVisible();
    expect(themesApi.create).toHaveBeenCalledWith({
      name: "Disco",
      illustration: "disco",
      locked: false,
      highlighted: false,
    });
    expect(screen.getByRole("button", { name: "Delete Disco" })).toBeVisible();
  });

  it("shows a theme's details and tracks", async () => {
    renderAt(`/backstage/themes/${THEME.id}`);

    expect(await screen.findByLabelText("Name")).toHaveValue("Disco");
    expect(screen.getByText("admin@example.test")).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: /Tracks/ })).getByText(
        "Le Freak",
      ),
    ).toBeVisible();
  });

  it("adds a track found in the catalog", async () => {
    themesApi.searchMusic.mockResolvedValue([GET_LUCKY]);
    themesApi.addTrack.mockResolvedValue({});
    renderAt(`/backstage/themes/${THEME.id}`);

    fireEvent.change(await screen.findByRole("searchbox"), {
      target: { value: "get lucky" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Add Get Lucky by Daft Punk, Pharrell Williams (2013)",
      }),
    );

    await waitFor(() =>
      expect(themesApi.addTrack).toHaveBeenCalledWith(THEME.id, GET_LUCKY),
    );
    expect(themesApi.searchMusic).toHaveBeenCalledWith("get lucky");
  });

  it("lets a result be fixed before it is added", async () => {
    themesApi.searchMusic.mockResolvedValue([GET_LUCKY]);
    themesApi.addTrack.mockResolvedValue({});
    renderAt(`/backstage/themes/${THEME.id}`);

    fireEvent.change(await screen.findByRole("searchbox"), {
      target: { value: "get lucky" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(
      await screen.findByRole("button", { name: /^Edit then add Get Lucky/ }),
    );
    fireEvent.change(screen.getByLabelText("Performers, one per line"), {
      target: { value: "Daft Punk\n\nPharrell Williams\nNile Rodgers" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(() =>
      expect(themesApi.addTrack).toHaveBeenCalledWith(THEME.id, {
        title: "Get Lucky",
        performers: ["Daft Punk", "Pharrell Williams", "Nile Rodgers"],
        year: 2013,
      }),
    );
  });

  it("shows the results twenty at a time", async () => {
    themesApi.searchMusic.mockResolvedValue(
      Array.from({ length: 45 }, (_, index) => ({
        ...GET_LUCKY,
        title: `Song ${index + 1}`,
      })),
    );
    renderAt(`/backstage/themes/${THEME.id}`);

    fireEvent.change(await screen.findByRole("searchbox"), {
      target: { value: "song" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    const results = await screen.findByRole("list", {
      name: "Search results 1 to 20 of 45",
    });
    expect(within(results).getAllByRole("listitem")).toHaveLength(20);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    const last = screen.getByRole("list", {
      name: "Search results 41 to 45 of 45",
    });
    expect(within(last).getByText("Song 45")).toBeVisible();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("deletes a theme only after a confirmation", async () => {
    themesApi.list.mockResolvedValue([]);
    themesApi.remove.mockResolvedValue(null);
    renderAt(`/backstage/themes/${THEME.id}`);

    fireEvent.click(
      await screen.findByRole("button", { name: "Delete Disco" }),
    );
    expect(themesApi.remove).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Confirm deleting Disco" }),
    );

    expect(await screen.findByText("No theme yet.")).toBeVisible();
    expect(themesApi.remove).toHaveBeenCalledWith(THEME.id);
  });
});
