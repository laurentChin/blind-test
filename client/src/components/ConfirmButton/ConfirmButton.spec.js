import fs from "node:fs";
import path from "node:path";
import React from "react";
import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import ConfirmButton from "@components/ConfirmButton/ConfirmButton";

const ask = () => screen.getByText("Stopper la partie").closest("button");
const confirm = () => screen.getByText("Confirmer l’arrêt").closest("button");

const expectInSight = (shown, hidden) => {
  expect(shown).not.toHaveAttribute("inert");
  expect(hidden).toHaveAttribute("inert");
};

describe("<ConfirmButton />", () => {
  let onConfirm;

  beforeEach(() => {
    jest.useFakeTimers();
    onConfirm = jest.fn();
    render(
      <ConfirmButton
        label="Stopper la partie"
        confirmLabel="Confirmer l’arrêt"
        onConfirm={onConfirm}
      />,
    );
  });

  afterEach(() => jest.useRealTimers());

  it("shows its confirming face on the first press", () => {
    expectInSight(ask(), confirm());

    fireEvent.click(ask());

    expectInSight(confirm(), ask());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("acts on the second press", () => {
    fireEvent.click(ask());
    fireEvent.click(confirm());

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("goes back to its first face after 3 seconds", () => {
    fireEvent.click(ask());
    act(() => jest.advanceTimersByTime(3000));

    expectInSight(ask(), confirm());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("moves the focus to the face in sight, for it to be announced", () => {
    ask().focus();
    fireEvent.click(ask());
    expect(confirm()).toHaveFocus();

    act(() => jest.advanceTimersByTime(3000));
    expect(ask()).toHaveFocus();
  });

  it("leaves the focus alone when it has moved elsewhere", () => {
    fireEvent.click(ask());
    confirm().blur();
    act(() => jest.advanceTimersByTime(3000));

    expect(document.body).toHaveFocus();
  });

  it("does not confirm by keeping Enter down", () => {
    fireEvent.click(ask());
    const held = createEvent.keyDown(confirm(), { key: "Enter", repeat: true });
    fireEvent(confirm(), held);

    expect(held.defaultPrevented).toBe(true);
  });
});

const stylesheet = (file) =>
  fs.readFileSync(path.join(__dirname, file), "utf-8");

describe("ConfirmButton stylesheet", () => {
  it("centres its button where the place is wider than it", () => {
    expect(stylesheet("ConfirmButton.css")).toMatch(
      /\.confirm-button \.button\s*{[^}]*margin-inline:\s*auto;/,
    );
  });

  it("keeps the width limits of the button in the settings drawer", () => {
    expect(
      stylesheet("../../pages/EverybodyPlays/SettingsPanel.css"),
    ).not.toMatch(/--button-(min|max)-width/);
  });
});
