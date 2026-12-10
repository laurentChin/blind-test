import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { RoleSelect } from "@pages/CreateSession/RoleSelect";

describe("<RoleSelect />", () => {
  it("offers the two roles as buttons", () => {
    render(<RoleSelect onSelect={jest.fn()} />);

    expect(screen.getByRole("button", { name: /^Joueur/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Animateur/ }),
    ).toBeInTheDocument();
  });

  it("picks the everybody-plays mode for the player", () => {
    const onSelect = jest.fn();
    render(<RoleSelect onSelect={onSelect} />);

    fireEvent.click(screen.getByTestId("select-player-role-btn"));

    expect(onSelect).toHaveBeenCalledWith("everybody-plays");
  });

  it("picks the classic mode for the host", () => {
    const onSelect = jest.fn();
    render(<RoleSelect onSelect={onSelect} />);

    fireEvent.click(screen.getByTestId("select-host-role-btn"));

    expect(onSelect).toHaveBeenCalledWith("classic");
  });

  it("offers the roles as actions, not toggles", () => {
    render(<RoleSelect onSelect={jest.fn()} />);

    for (const button of screen.getAllByRole("button")) {
      expect(button).not.toHaveAttribute("aria-pressed");
    }
  });

  it("keeps the separator out of the accessibility tree", () => {
    render(<RoleSelect onSelect={jest.fn()} />);

    expect(screen.getByText("ou")).toHaveAttribute("aria-hidden", "true");
  });
});
