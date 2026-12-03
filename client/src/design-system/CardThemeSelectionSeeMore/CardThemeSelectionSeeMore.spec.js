import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CardThemeSelectionSeeMore from "@design-systems/CardThemeSelectionSeeMore/CardThemeSelectionSeeMore";

describe("CardThemeSelectionSeeMore", () => {
  it("is a button named after its default title", () => {
    render(<CardThemeSelectionSeeMore />);

    expect(screen.getByRole("button", { name: "Voir plus" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("writes the title it is given", () => {
    render(<CardThemeSelectionSeeMore title="Autres thèmes" />);

    expect(
      screen.getByRole("button", { name: "Autres thèmes" }),
    ).toBeInTheDocument();
  });

  it("draws a decorative chevron", () => {
    const { container } = render(<CardThemeSelectionSeeMore />);

    const icon = container.querySelector(".icon");

    expect(icon).toHaveAttribute("data-name", "chevron-right");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("is not announced as a toggle unless `selected` is passed", () => {
    const { rerender } = render(<CardThemeSelectionSeeMore />);

    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");

    rerender(<CardThemeSelectionSeeMore selected={false} />);

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");

    rerender(<CardThemeSelectionSeeMore selected />);

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("is reachable and activable with the keyboard", async () => {
    const onClick = jest.fn();
    render(<CardThemeSelectionSeeMore onClick={onClick} />);

    await userEvent.tab();

    expect(screen.getByRole("button")).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("keeps its own semantics when a caller spreads props", () => {
    render(
      <CardThemeSelectionSeeMore
        selected
        type="submit"
        className="other"
        aria-pressed={false}
        aria-haspopup="dialog"
      />,
    );

    const card = screen.getByRole("button");

    expect(card).toHaveAttribute("type", "button");
    expect(card).toHaveClass("card-theme-selection-see-more");
    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(card).toHaveAttribute("aria-haspopup", "dialog");
  });
});
