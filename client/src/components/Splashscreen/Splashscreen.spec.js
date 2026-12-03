import React from "react";
import { render, screen } from "@testing-library/react";

import Splashscreen from "@components/Splashscreen/Splashscreen";

describe("Splashscreen", () => {
  it("is headed by the app logo", () => {
    render(<Splashscreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "C-KOI" }),
    ).toBeInTheDocument();
  });

  it("shows the tagline", () => {
    render(<Splashscreen />);

    expect(
      screen.getByText(/Le blind test qui illumine\s*tes soirées/),
    ).toBeInTheDocument();
  });
});
