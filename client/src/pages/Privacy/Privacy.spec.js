import React from "react";
import { render, screen } from "@testing-library/react";

import { Privacy } from "@pages/Privacy/Privacy";

describe("Privacy", () => {
  it("covers players, accounts, sign-in providers, recipients and rights", () => {
    render(<Privacy />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy policy" }),
    ).toBeInTheDocument();

    [
      "Playing",
      "Backstage accounts",
      "Google and Apple sign-in",
      "Who receives data",
      "Keeping, access and deletion",
    ].forEach((name) =>
      expect(
        screen.getByRole("heading", { level: 2, name }),
      ).toBeInTheDocument(),
    );
  });

  it("states Google's Limited Use commitment and links its policy", () => {
    render(<Privacy />);

    expect(
      screen.getByRole("link", {
        name: /Google API Services User Data Policy/,
      }),
    ).toHaveAttribute(
      "href",
      "https://developers.google.com/terms/api-services-user-data-policy",
    );
    expect(screen.getByText(/Limited Use requirements/)).toBeInTheDocument();
  });

  it("gives a way to ask for deletion", () => {
    render(<Privacy />);

    expect(
      screen.getByRole("link", { name: /@/ }).getAttribute("href"),
    ).toMatch(/^mailto:.+@.+/);
  });
});
