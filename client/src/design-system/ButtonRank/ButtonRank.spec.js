import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import ButtonRank from "@design-system/ButtonRank/ButtonRank";

const button = () => screen.getByRole("button");
const crown = () => button().querySelector("img");

describe("ButtonRank", () => {
  it.each([
    [1, "1er"],
    [2, "2e"],
    [3, "3e"],
  ])("shows rank %i as %s, and nothing else", (rank, written) => {
    render(<ButtonRank rank={rank} />);

    expect(button()).toHaveTextContent(written, { normalizeWhitespace: true });
    expect(button().textContent).toBe(written);
  });

  it.each([
    [1, "1er ex æquo"],
    [3, "3e ex æquo"],
  ])("says a shared rank %i is shared", (rank, written) => {
    render(<ButtonRank rank={rank} tied />);

    expect(button().textContent).toBe(written);
  });

  it.each([false, true])(
    "crowns the first place before its rank, decoratively (shared: %s)",
    (tied) => {
      render(<ButtonRank rank={1} tied={tied} />);

      expect(crown()).toHaveAttribute("alt", "");
      expect(crown().nextElementSibling).toHaveTextContent("1er");
    },
  );

  it.each([2, 3, 10])("draws no crown for rank %i", (rank) => {
    render(<ButtonRank rank={rank} />);

    expect(crown()).toBeNull();
  });

  it("is named after the rank and what it opens", () => {
    render(<ButtonRank rank={3} />);

    expect(
      screen.getByRole("button", {
        name: "Classement : 3e, voir le classement",
      }),
    ).toBeInTheDocument();
  });

  it("says a shared rank in its name too", () => {
    render(<ButtonRank rank={1} tied />);

    expect(button()).toHaveAccessibleName(
      "Classement : 1er ex æquo, voir le classement",
    );
  });

  it("is a button that opens a dialog", () => {
    render(<ButtonRank rank={3} />);

    expect(button()).toHaveAttribute("type", "button");
    expect(button()).toHaveAttribute("aria-haspopup", "dialog");
  });

  it.each([true, false])(
    "lets the screen say whether the list is open (%s)",
    (open) => {
      render(<ButtonRank rank={3} aria-expanded={open} />);

      expect(button()).toHaveAttribute("aria-expanded", String(open));
    },
  );

  it("calls the handler when it is clicked", () => {
    const onClick = jest.fn();
    render(<ButtonRank rank={3} onClick={onClick} />);

    fireEvent.click(button());

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lets the other native attributes through to the button", () => {
    render(<ButtonRank rank={3} id="rank" popoverTarget="ranking" />);

    expect(button()).toHaveAttribute("id", "rank");
    expect(button()).toHaveAttribute("popovertarget", "ranking");
  });

  it("keeps the background and the veil out of the accessibility tree", () => {
    render(<ButtonRank rank={3} />);

    for (const layer of button().querySelectorAll(
      ".button-rank-background, .button-rank-veil",
    )) {
      expect(layer).toHaveAttribute("aria-hidden", "true");
    }
  });
});

// The look and the states live in the stylesheet, which the stub hides from a
// rendering test: these read it, for the rules a later edit could silently
// break.
describe("ButtonRank stylesheet", () => {
  // Without the comments, which name what the rules must not declare.
  const css = fs
    .readFileSync(path.join(__dirname, "ButtonRank.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("is a 30px pill with a 44px touch area", () => {
    expect(css).toMatch(/block-size:\s*var\(--size-30\)/);
    expect(css).toMatch(/border-radius:\s*var\(--radius-full\)/);
    expect(css).toMatch(/--button-rank-hit-size:\s*44px/);
    expect(css).toMatch(
      /\.button-rank::before\s*\{[^}]*inset-block:\s*calc\(\(100% - var\(--button-rank-hit-size\)\) \/ 2\)/,
    );
  });

  it("aligns its content, which some browsers would not do for a button", () => {
    expect(css).toMatch(/\.button-rank\s*\{[^}]*align-items:\s*center/);
  });

  it("writes the rank in the small heading style, on dark", () => {
    expect(css).toMatch(/font:\s*var\(--font-heading-sm\)/);
    expect(css).toMatch(/color:\s*var\(--color-text-on-dark\)/);
  });

  it("blends the background and its border into what is behind", () => {
    expect(css).toMatch(
      /\.button-rank-background,\s*\.button-rank-veil\s*\{[^}]*background-color:\s*var\(--color-background-default\)/,
    );
    expect(css).toMatch(
      /\.button-rank-background\s*\{[^}]*border:\s*var\(--border-width-default\) solid var\(--color-border-default\)[^}]*mix-blend-mode:\s*plus-lighter/,
    );
  });

  // A stacking context on the button would cut its layer off from the backdrop.
  it("never isolates the blended layer from the backdrop", () => {
    expect(css).not.toMatch(/z-index|isolation|transform|opacity:\s*0\.\d/);
  });

  it("keeps the veil inside the border", () => {
    expect(css).toMatch(
      /\.button-rank-veil\s*\{[^}]*inset:\s*var\(--border-width-default\)[^}]*opacity:\s*0/,
    );
  });

  it("veils at half on hover, only where there is a pointer to hover with", () => {
    expect(css).toMatch(/--button-rank-hover-veil:\s*50%/);
    expect(css).toMatch(
      /@media \(hover: hover\)\s*\{\s*\.button-rank:hover > \.button-rank-veil\s*\{\s*opacity:\s*var\(--button-rank-hover-veil\)/,
    );
  });

  it("veils in full when pressed or while the list is open, over hover", () => {
    expect(css).toMatch(/--button-rank-pressed-veil:\s*100%/);
    expect(css).toMatch(
      /\.button-rank:active > \.button-rank-veil,\s*\.button-rank\[aria-expanded="true"\] > \.button-rank-veil\s*\{\s*opacity:\s*var\(--button-rank-pressed-veil\)/,
    );
    expect(css.indexOf(".button-rank:active")).toBeGreaterThan(
      css.indexOf(".button-rank:hover"),
    );
  });

  it("rings the keyboard focus inside, with no light edge around", () => {
    expect(css).toMatch(
      /\.button-rank:focus-visible\s*\{[^}]*outline:\s*var\(--border-width-focus\) solid transparent/,
    );
    expect(css).toMatch(
      /\.button-rank:focus-visible::after\s*\{[^}]*box-shadow:\s*inset 0 0 0 var\(--border-width-focus\) var\(--color-brand-secondary\)/,
    );
    expect(css).toMatch(
      /\.button-rank:focus-visible > \.button-rank-background\s*\{\s*border-color:\s*transparent/,
    );
  });

  it("sizes the crown, with a gap before the rank", () => {
    expect(css).toMatch(/gap:\s*var\(--gap-xs\)/);
    expect(css).toMatch(
      /\.button-rank-crown\s*\{[^}]*inline-size:\s*var\(--size-20\)/,
    );
  });
});

describe("ButtonRank crown", () => {
  it("keeps its own two colors, in the asset", () => {
    const svg = fs.readFileSync(
      path.join(__dirname, "assets", "crown.svg"),
      "utf8",
    );

    expect(svg).toMatch(/fill="#ffca39"/);
    expect(svg).toMatch(/fill="#fff"/);
    expect(svg).not.toMatch(/currentColor/);
  });
});
