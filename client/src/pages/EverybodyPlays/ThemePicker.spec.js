import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, fireEvent } from "@testing-library/react";

import { ThemePicker } from "@pages/EverybodyPlays/ThemePicker";

const themes = Array.from({ length: 12 }, (_, index) => ({
  id: `${index}`,
  name: `Theme ${index}`,
  highlighted: index > 0,
}));

const setup = (list = themes) =>
  render(
    <ThemePicker
      themes={list}
      onToggle={() => {}}
      customTheme=""
      onCustomThemeChange={() => {}}
    />,
  );

describe("<ThemePicker />", () => {
  it("features nine highlighted themes, the others behind 'Voir plus'", () => {
    const { getByText, queryByText } = setup();

    expect(getByText("Theme 9")).toBeTruthy();
    expect(queryByText("Theme 0")).toBeNull();
    expect(queryByText("Theme 10")).toBeNull();

    fireEvent.click(getByText("Voir plus"));

    expect(getByText("Theme 0")).toBeTruthy();
    expect(getByText("Theme 11")).toBeTruthy();
  });

  it("features the first themes when none is highlighted", () => {
    const { getByText, queryByText } = setup([
      { id: "a", name: "Alone", highlighted: false },
    ]);

    expect(getByText("Alone")).toBeTruthy();
    expect(queryByText("Voir plus")).toBeNull();
  });
});

describe("ThemePicker stylesheet", () => {
  it("keeps the minimum width of the field for one's own theme", () => {
    const [field] = fs
      .readFileSync(path.join(__dirname, "ThemePicker.css"), "utf-8")
      .match(/\.theme-picker-custom-field\s*{[^}]*}/);

    expect(field).not.toMatch(/min-inline-size/);
  });
});
