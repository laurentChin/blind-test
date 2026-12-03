import React from "react";
import { render, screen } from "@testing-library/react";

import SetupScreen, {
  SPLASH_PHASES,
} from "@components/SetupScreen/SetupScreen";

const renderScreen = (props) =>
  render(
    <SetupScreen {...props}>
      <button type="button">Create a game</button>
    </SetupScreen>,
  );

describe("SetupScreen", () => {
  it("exposes the three phases of the splash screen", () => {
    expect(SPLASH_PHASES).toEqual(["showing", "leaving", "done"]);
  });

  it("opens the design-system scope", () => {
    const { container } = renderScreen();

    expect(container.firstChild).toHaveClass("design-system", "setup-screen");
  });

  it("keeps its backdrop out of the accessibility tree", () => {
    const { container } = renderScreen();

    expect(container.querySelector(".setup-screen-backdrop")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("shows the splash screen alone while it is showing", () => {
    const { container } = renderScreen({ splashPhase: "showing" });

    expect(
      screen.getByRole("heading", { level: 1, name: "C-KOI" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".setup-screen-content")).toHaveAttribute(
      "inert",
    );
  });

  it("hides the splash screen from assistive technologies as it leaves", () => {
    const { container } = renderScreen({ splashPhase: "leaving" });

    expect(container.querySelector(".setup-screen-splash")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(container.querySelector(".setup-screen-content")).toHaveAttribute(
      "inert",
    );
  });

  it("removes the splash screen and hands over to the content when done", () => {
    const { container } = renderScreen({ splashPhase: "done" });

    expect(container.querySelector(".setup-screen-splash")).toBeNull();
    expect(
      container.querySelector(".setup-screen-content"),
    ).not.toHaveAttribute("inert");
    expect(
      screen.getByRole("button", { name: "Create a game" }),
    ).toBeInTheDocument();
  });

  it("defaults to no splash screen", () => {
    const { container } = renderScreen();

    expect(container.firstChild).toHaveAttribute("data-splash", "done");
  });

  it("hands the fade duration to the stylesheet", () => {
    const { container } = renderScreen({ fadeDuration: 600 });

    expect(
      container.firstChild.style.getPropertyValue(
        "--setup-screen-fade-duration",
      ),
    ).toBe("600ms");
  });
});
