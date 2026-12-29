import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CardThemeSelection from "@design-system/CardThemeSelection/CardThemeSelection";

describe("CardThemeSelection", () => {
  it("is a button named after its title", () => {
    render(<CardThemeSelection theme="disco" title="Disco" />);

    const card = screen.getByRole("button", { name: "Disco" });

    expect(card).toHaveAttribute("type", "button");
    expect(card).toHaveAttribute("data-layout", "vertical");
  });

  it("draws its theme as a decorative image", () => {
    const { container } = render(
      <CardThemeSelection theme="rock" title="Rock" />,
    );

    const image = container.querySelector("img");

    expect(image).toHaveAttribute("data-theme", "rock");
    expect(image).toHaveAttribute("alt", "");
  });

  it.each([
    ["vertical", "130"],
    ["horizontal", "64"],
  ])("sizes the image of the %s layout on the %s step", (layout, size) => {
    const { container } = render(
      <CardThemeSelection theme="rap" title="Rap" layout={layout} />,
    );

    expect(container.querySelector("img")).toHaveAttribute("data-size", size);
  });

  it("is a toggle in the grid, not pressed until selected", () => {
    const { rerender } = render(
      <CardThemeSelection theme="disco" title="Disco" />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");

    rerender(<CardThemeSelection theme="disco" title="Disco" selected />);

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("draws a pencil for the action of the horizontal card, and names the button with its word", () => {
    const { container } = render(
      <CardThemeSelection
        layout="horizontal"
        theme="disco"
        title="Disco"
        action="Modifier"
      />,
    );

    expect(container.querySelector("svg")).toHaveAttribute("data-name", "edit");
    expect(screen.getByText("Modifier")).toHaveClass(
      "card-theme-selection-action",
    );
    expect(
      screen.getByRole("button", { name: "Disco Modifier" }),
    ).toBeInTheDocument();
  });

  it("is not announced as a toggle when it only recalls a theme", () => {
    render(
      <CardThemeSelection
        layout="horizontal"
        theme="disco"
        title="Disco"
        action="Modifier"
      />,
    );

    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("writes nothing but its title in a horizontal card without action", () => {
    const { container } = render(
      <CardThemeSelection layout="horizontal" theme="disco" title="Disco" />,
    );

    expect(container.querySelector("svg")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Disco" })).toHaveTextContent(
      /^Disco$/,
    );
  });

  it("can still be selected in the horizontal layout", () => {
    render(
      <CardThemeSelection
        layout="horizontal"
        theme="disco"
        title="Disco"
        selected
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("leaves the action out of the vertical layout", () => {
    const { container } = render(
      <CardThemeSelection theme="disco" title="Disco" action="Modifier" />,
    );

    expect(container.querySelector("svg")).not.toBeInTheDocument();
    expect(screen.queryByText("Modifier")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("is reachable and activable with the keyboard", async () => {
    const onClick = jest.fn();
    render(
      <CardThemeSelection theme="disco" title="Disco" onClick={onClick} />,
    );

    await userEvent.tab();

    expect(screen.getByRole("button")).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("keeps its own semantics when a caller spreads props", () => {
    render(
      <CardThemeSelection
        theme="disco"
        title="Disco"
        selected
        type="submit"
        aria-pressed={false}
      />,
    );

    const card = screen.getByRole("button");

    expect(card).toHaveAttribute("type", "button");
    expect(card).toHaveAttribute("aria-pressed", "true");
  });
});

// Pressed is a state of the button, handled in the stylesheet: no rendering
// test can see it through the stub, so this reads the stylesheet itself.
const css = fs.readFileSync(
  path.join(__dirname, "CardThemeSelection.css"),
  "utf8",
);

describe("CardThemeSelection stylesheet", () => {
  it("keeps the horizontal card between its two widths", () => {
    const [horizontal] = css.match(
      /\.card-theme-selection\[data-layout="horizontal"\]\s*{[^}]*}/,
    );

    expect(horizontal).toMatch(/--card-theme-selection-min-width:\s*240px;/);
    expect(horizontal).toMatch(/--card-theme-selection-max-width:\s*340px;/);
    // A parent narrower than the minimum wins: the card never overflows it.
    expect(horizontal).toMatch(
      /min-inline-size:\s*min\(100%,\s*var\(--card-theme-selection-min-width\)\);/,
    );
    expect(horizontal).toMatch(
      /max-inline-size:\s*var\(--card-theme-selection-max-width\);/,
    );
  });

  it("keeps the word of the action for screen readers only", () => {
    const [action] = css.match(/\.card-theme-selection-action\s*{[^}]*}/);

    expect(action).toMatch(/position:\s*absolute;/);
    expect(action).toMatch(/inline-size:\s*1px;/);
    expect(action).toMatch(/clip-path:\s*inset\(50%\);/);
  });

  it("shrinks evenly when pressed, and comes back without a spring", () => {
    expect(css).toMatch(
      /:active\s*{\s*scale:\s*var\(--motion-press-scale-large\);/,
    );
    expect(css).toMatch(
      /transition:\s*scale var\(--motion-press-duration\) var\(--motion-press-easing\);/,
    );
    expect(css).not.toMatch(/--motion-spring-/);
  });
});
