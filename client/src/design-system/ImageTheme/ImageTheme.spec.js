import React from "react";
import { render, screen } from "@testing-library/react";

import ImageTheme, {
  THEME_IDS,
  THEME_SIZES,
} from "@design-systems/ImageTheme/ImageTheme";

describe("ImageTheme", () => {
  it("holds the twelve themes of the Figma component set", () => {
    expect(THEME_IDS).toEqual([
      "default",
      "disney",
      "disco",
      "eightiesNineties",
      "tvSeries",
      "filmMusic",
      "frenchVariety",
      "rap",
      "electro",
      "rock",
      "summerHit",
      "reggae",
    ]);
  });

  it.each(THEME_IDS)("draws the %s theme", (theme) => {
    const { container } = render(<ImageTheme theme={theme} />);

    const image = container.querySelector("img");

    expect(image).toHaveAttribute("data-theme", theme);
    expect(image).toHaveAttribute("src");
  });

  it("is the default theme at the grid size unless told otherwise", () => {
    const { container } = render(<ImageTheme />);

    const image = container.querySelector("img");

    expect(image).toHaveAttribute("data-theme", "default");
    expect(image).toHaveAttribute("data-size", "xl");
  });

  it.each(THEME_SIZES)("takes the %s step of the image scale", (size) => {
    const { container } = render(<ImageTheme size={size} />);

    expect(container.querySelector("img")).toHaveAttribute("data-size", size);
  });

  it("is decorative unless given a name", () => {
    const { rerender } = render(<ImageTheme theme="rock" />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    rerender(<ImageTheme theme="rock" alt="Rock" />);

    expect(screen.getByRole("img", { name: "Rock" })).toBeInTheDocument();
  });
});
