import React from "react";
import {
  fireEvent,
  render as renderInPage,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import Backstage from "@pages/Backstage/Backstage";
import { authClient } from "@pages/Backstage/authClient";

jest.mock("@pages/Backstage/authClient", () => ({
  ROLE: { REGULAR: "regular", ADMINISTRATOR: "administrator" },
  authClient: {
    useSession: jest.fn(),
    signOut: jest.fn(),
    signIn: {
      magicLink: jest.fn(),
      passkey: jest.fn(),
      social: jest.fn(),
    },
    passkey: { addPasskey: jest.fn() },
    admin: { listUsers: jest.fn(), setRole: jest.fn() },
  },
}));

// Mounted under /backstage/*, as in App.js: its own routes are relative.
const render = (ui) =>
  renderInPage(
    <MemoryRouter initialEntries={["/backstage"]}>
      <Routes>
        <Route path="/backstage/*" element={ui} />
      </Routes>
    </MemoryRouter>,
  );

const signedInAs = (role) =>
  authClient.useSession.mockReturnValue({
    data: { user: { email: "me@example.test", role } },
    isPending: false,
    error: null,
  });

describe("Backstage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authClient.admin.listUsers.mockResolvedValue({
      data: {
        total: 1,
        users: [
          {
            id: "42",
            email: "player@example.test",
            role: "regular",
            createdAt: "2026-11-30T10:00:00Z",
          },
        ],
      },
      error: null,
    });
  });

  it("asks a visitor to sign in and sends the e-mail link", async () => {
    authClient.useSession.mockReturnValue({ data: null, isPending: false });
    authClient.signIn.magicLink.mockResolvedValue({ error: null });
    render(<Backstage />);

    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "me@example.test" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "E-mail me a sign-in link" }),
    );

    expect(await screen.findByText(/Check me@example.test/)).toBeVisible();
    expect(authClient.signIn.magicLink).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "me@example.test",
        callbackURL: `${window.location.origin}/backstage`,
      }),
    );
  });

  it("refuses a regular user without asking for the user list", () => {
    signedInAs("regular");
    render(<Backstage />);

    expect(screen.getByRole("alert")).toHaveTextContent(/administrators/);
    expect(authClient.admin.listUsers).not.toHaveBeenCalled();
  });

  it("promotes a user only after a confirmation", async () => {
    signedInAs("administrator");
    authClient.admin.setRole.mockResolvedValue({ error: null });
    render(<Backstage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Promote player@example.test",
      }),
    );
    expect(authClient.admin.setRole).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Confirm promoting player@example.test",
      }),
    );

    await waitFor(() =>
      expect(authClient.admin.listUsers).toHaveBeenCalledTimes(2),
    );
    expect(authClient.admin.setRole).toHaveBeenCalledWith({
      userId: "42",
      role: "administrator",
    });
  });

  it.each([
    ["fails", { data: null, error: new Error("404") }],
    ["answers with the app's page", { data: "<!doctype html>", error: null }],
  ])("says so when authentication %s", (_, result) => {
    authClient.useSession.mockReturnValue({ ...result, isPending: false });
    render(<Backstage />);

    expect(screen.getByRole("alert")).toHaveTextContent(/unavailable/);
  });
});
