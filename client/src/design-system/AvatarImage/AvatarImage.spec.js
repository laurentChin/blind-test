import React from "react";
import { render, screen } from "@testing-library/react";

import AvatarImage, {
  AVATAR_IDS,
} from "@design-system/AvatarImage/AvatarImage";

describe("AvatarImage", () => {
  it("offers the 16 avatars of the Figma component set", () => {
    expect(AVATAR_IDS).toHaveLength(16);
    expect(AVATAR_IDS).toContain("fleur-bleue");
  });

  it.each(AVATAR_IDS)("gives %s its own asset", (image) => {
    const { container } = render(<AvatarImage image={image} />);
    const element = container.querySelector("img");

    expect(element).toHaveAttribute("data-image", image);
    expect(element.getAttribute("src")).toContain(image);
  });

  it("is decorative by default: the name beside it says who it is", () => {
    const { container } = render(<AvatarImage image="fleur-bleue" />);

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("takes an accessible name where it stands alone", () => {
    render(<AvatarImage image="fleur-bleue" alt="Fleur bleue" />);

    expect(
      screen.getByRole("img", { name: "Fleur bleue" }),
    ).toBeInTheDocument();
  });
});
