import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import AvatarGrid from "@design-system/AvatarGrid/AvatarGrid";
import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";

const renderGrid = (props) =>
  render(
    <AvatarGrid
      label="Avatar"
      addLabel="Générer un nouvel avatar"
      onAdd={() => {}}
      {...props}
    >
      <AvatarSelectable name="avatar" image="lotus-rose" label="Un" />
      <AvatarSelectable name="avatar" image="fleur-bleue" label="Deux" />
    </AvatarGrid>,
  );

describe("AvatarGrid", () => {
  it("is a group named after its label", () => {
    renderGrid();

    expect(screen.getByRole("group", { name: "Avatar" })).toBeInTheDocument();
  });

  it("holds the avatars as radios of one group", () => {
    renderGrid();

    fireEvent.click(screen.getByRole("radio", { name: "Un" }));
    fireEvent.click(screen.getByRole("radio", { name: "Deux" }));

    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Un" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Deux" })).toBeChecked();
  });

  it("puts the add button last, named after its label", () => {
    renderGrid();

    const cells = screen.getByRole("group").children;
    const add = screen.getByRole("button", {
      name: "Générer un nouvel avatar",
    });

    expect(cells[cells.length - 1]).toBe(add);
  });

  it("calls the handler when the add button is clicked", () => {
    const onAdd = jest.fn();
    renderGrid({ onAdd });

    fireEvent.click(screen.getByRole("button"));

    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("leaves the add button out without a handler", () => {
    renderGrid({ onAdd: undefined });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

// The columns come from container queries, which no rendering test can run
// through the stub: these read the stylesheet itself, for the rules a later
// edit could silently break.
const css = fs.readFileSync(path.join(__dirname, "AvatarGrid.css"), "utf8");

describe("AvatarGrid stylesheet", () => {
  it("is a query container, the grid inside it", () => {
    expect(css).toMatch(/\.avatar-grid\s*{\s*container-type:\s*inline-size/);
  });

  it("fills its width with the columns below, or more once the avatars shrink", () => {
    expect(css.replace(/\s+/g, " ")).toContain(
      "repeat( auto-fill, minmax( min( (100% - var(--gap-md) * (var(--avatar-grid-columns) - 1)) / var(--avatar-grid-columns) - 0.5px, var(--elastic-size-90-64) ), 1fr ) )",
    );
  });

  it("only brings the rows closer in a low window, not the columns", () => {
    expect(css).toMatch(/gap:\s*var\(--gap-md-elastic\) var\(--gap-md\)/);
  });

  it("starts with 4 columns", () => {
    expect(css).toMatch(/--avatar-grid-columns:\s*4;/);
  });

  it("adds a column when the cells would pass 90px: ceil((width + 16) / 106)", () => {
    // From 4 columns on, up to 9: the width where n columns start is
    // 106 × (n − 1) − 16 + 1.
    for (let columns = 5; columns <= 9; columns++) {
      const width = 106 * (columns - 1) - 16 + 1;
      expect(css).toMatch(
        new RegExp(
          `@container \\(min-width: ${width}px\\)\\s*{\\s*\\.avatar-grid-cells\\s*{\\s*--avatar-grid-columns:\\s*${columns};`,
        ),
      );
    }
  });
});
