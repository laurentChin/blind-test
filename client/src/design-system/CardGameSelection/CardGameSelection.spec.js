import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CardGameSelection from "@design-systems/CardGameSelection/CardGameSelection";
import ImageParticipant from "@design-systems/ImageParticipant/ImageParticipant";

const renderCard = (props) =>
  render(
    <CardGameSelection
      image={<ImageParticipant participant="host" />}
      title="Animer"
      text="Lance une partie"
      {...props}
    />,
  );

describe("CardGameSelection", () => {
  it("is a button named after its title and text", () => {
    renderCard();

    expect(
      screen.getByRole("button", { name: /Animer\s*Lance une partie/ }),
    ).toHaveAttribute("type", "button");
  });

  it("writes the title, then the text", () => {
    renderCard();

    const [title, text] = screen.getByRole("button").children[1].children;

    expect(title).toHaveTextContent("Animer");
    expect(text).toHaveTextContent("Lance une partie");
  });

  // A button only takes phrasing content: a heading or a paragraph in there
  // would be invalid HTML.
  it("is made of phrasing content only", () => {
    renderCard();

    const tags = [...screen.getByRole("button").querySelectorAll("*")].map(
      (element) => element.tagName,
    );

    expect(new Set(tags)).toEqual(new Set(["SPAN", "IMG"]));
  });

  it("draws the image it is given, out of the accessible name", () => {
    renderCard();

    expect(screen.getByRole("button").querySelector("img")).toHaveAttribute(
      "data-participant",
      "host",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("is not pressed until it is selected", () => {
    const { unmount } = renderCard();

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");

    unmount();
    renderCard({ selected: true });

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("is reachable and activable with the keyboard", async () => {
    const onClick = jest.fn();
    renderCard({ onClick });

    await userEvent.tab();

    expect(screen.getByRole("button")).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("stays silent when disabled", async () => {
    const onClick = jest.fn();
    renderCard({ onClick, disabled: true });

    await userEvent.click(screen.getByRole("button"));

    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps its own semantics when a caller spreads props", () => {
    renderCard({ selected: true, type: "submit", "aria-pressed": false });

    const card = screen.getByRole("button");

    expect(card).toHaveAttribute("type", "button");
    expect(card).toHaveAttribute("aria-pressed", "true");
  });
});

// Hover, pressed and focus are states of the button, handled in the
// stylesheet: these read it for the rules a later edit could silently break.
describe("CardGameSelection stylesheet", () => {
  const css = fs.readFileSync(
    path.join(__dirname, "CardGameSelection.css"),
    "utf8",
  );

  it("hovers only where there is a pointer to hover with", () => {
    expect(css).toMatch(
      /@media \(hover: hover\)\s*\{\s*\.card-game-selection:hover/,
    );
  });

  // A selected or focused card wears a halo on rules more specific than a bare
  // `:active`: pressing one would keep the shadow unless pressed outranks them
  // and is declared after them all.
  it("drops every shadow when pressed, selected or not", () => {
    const pressed =
      /\.card-game-selection:active,\s*\.card-game-selection\[aria-pressed="true"\]:active\s*\{[^}]*box-shadow:\s*none/;

    expect(css).toMatch(pressed);
    expect(css.search(pressed)).toBeGreaterThan(
      css.lastIndexOf("box-shadow: var(--shadow-card-hover)"),
    );
  });

  it("rings the selected and the focused card inside its edge", () => {
    expect(css).toMatch(
      /\[aria-pressed="true"\],\s*\.card-game-selection:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-selected\) solid var\(--color-brand-secondary\)[^}]*outline-offset:\s*calc\(var\(--border-width-selected\) \* -1\)/,
    );
  });

  it("tells a focused card apart from a merely selected one", () => {
    expect(css).toMatch(
      /\[aria-pressed="true"\]:focus-visible\s*\{[^}]*box-shadow:\s*var\(--shadow-card-hover\)/,
    );
  });
});
