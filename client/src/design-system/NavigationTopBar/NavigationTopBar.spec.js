import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import NavigationTopBar, {
  TOP_BAR_ACTION_ICONS,
} from "@design-system/NavigationTopBar/NavigationTopBar";

const settings = (props) => ({
  icon: "settings",
  label: "Ouvrir les réglages",
  onClick: () => {},
  ...props,
});

describe("NavigationTopBar", () => {
  it("is the header of the page", () => {
    render(<NavigationTopBar />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it("shows the app logo lockup, set horizontally", () => {
    render(<NavigationTopBar />);

    expect(screen.getByRole("img", { name: "C-KOI" })).toHaveAttribute(
      "data-orientation",
      "horizontal",
    );
  });

  it("has no link without a handler for the logo", () => {
    render(<NavigationTopBar />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("hands a click on the logo to the handler instead of following it", () => {
    const onLogoClick = jest.fn();
    render(<NavigationTopBar onLogoClick={onLogoClick} />);
    const link = screen.getByRole("link", {
      name: "C-KOI, revenir au début de la création",
    });

    expect(link).toHaveAttribute("href", "/");
    expect(fireEvent.click(link)).toBe(false);
    expect(onLogoClick).toHaveBeenCalledTimes(1);
  });

  it("leaves a modified click on the logo to the browser", () => {
    const onLogoClick = jest.fn();
    render(<NavigationTopBar onLogoClick={onLogoClick} />);

    fireEvent.click(screen.getByRole("link"), { metaKey: true });

    expect(onLogoClick).not.toHaveBeenCalled();
  });

  it("has no button without an action", () => {
    render(<NavigationTopBar />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers the two icons the Figma component swaps between", () => {
    expect(TOP_BAR_ACTION_ICONS).toEqual(["settings", "close"]);
  });

  it.each(TOP_BAR_ACTION_ICONS)("draws the %s icon in the button", (icon) => {
    render(<NavigationTopBar action={settings({ icon })} />);

    expect(
      screen.getByRole("button").querySelector(`[data-name="${icon}"]`),
    ).toBeInTheDocument();
  });

  it("names the button after the label of the action", () => {
    render(<NavigationTopBar action={settings()} />);

    expect(
      screen.getByRole("button", { name: "Ouvrir les réglages" }),
    ).toHaveAttribute("type", "button");
  });

  it("is an icon button for a dark background", () => {
    render(<NavigationTopBar action={settings()} />);

    expect(screen.getByRole("button")).toHaveAttribute("data-tone", "onDark");
  });

  it("calls the action when the button is clicked", () => {
    const onClick = jest.fn();
    render(<NavigationTopBar action={settings({ onClick })} />);

    fireEvent.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("names its state in camelCase", () => {
    const { rerender } = render(<NavigationTopBar />);
    expect(screen.getByRole("banner")).toHaveAttribute("data-state", "default");

    rerender(<NavigationTopBar musicProvider="spotify" />);
    expect(screen.getByRole("banner")).toHaveAttribute(
      "data-state",
      "musicConnected",
    );
  });

  it("says which music provider is connected", () => {
    render(<NavigationTopBar musicProvider="spotify" />);

    expect(screen.getByRole("img", { name: "Spotify" })).toHaveAttribute(
      "data-size",
      "30",
    );
    expect(screen.getByText("Connecté")).toBeInTheDocument();
  });

  it("says nothing about a connection without a provider", () => {
    render(<NavigationTopBar action={settings()} />);

    expect(screen.queryByText("Connecté")).not.toBeInTheDocument();
  });

  it("replaces the action with the connection status", () => {
    render(<NavigationTopBar musicProvider="deezer" action={settings()} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Connecté")).toBeInTheDocument();
  });
});

// The bar is the height of its icon button — the disc between two paddings —
// in every state, even the ones that draw no button.
describe("NavigationTopBar stylesheet", () => {
  const css = fs.readFileSync(
    path.join(__dirname, "NavigationTopBar.css"),
    "utf8",
  );

  it("is at least 56px high, with or without a button", () => {
    expect(css).toMatch(
      /min-block-size:\s*calc\(var\(--padding-xs\) \* 2 \+ var\(--size-40\)\)/,
    );
  });

  describe("music source as a button", () => {
    it("is plain text without a handler", () => {
      render(<NavigationTopBar musicProvider="spotify" />);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("is a button, read as the provider connected, once there is a handler", () => {
      const onMusicProviderClick = jest.fn();
      render(
        <NavigationTopBar
          musicProvider="spotify"
          onMusicProviderClick={onMusicProviderClick}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Spotify Connecté" }));

      expect(onMusicProviderClick).toHaveBeenCalledTimes(1);
    });
  });
});
