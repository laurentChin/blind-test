import React from "react";
import { render, screen } from "@testing-library/react";

import { QrCode } from "@components/QrCode/QrCode";

describe("<QrCode />", () => {
  it("is an image named after what it opens", () => {
    render(<QrCode value="https://c-koi.fr/session/abc" />);

    expect(
      screen.getByRole("img", { name: "QR code pour rejoindre la partie" }),
    ).toBeTruthy();
  });

  it("draws an eye in the three corners, the K at the centre", () => {
    const { container } = render(
      <QrCode value="https://c-koi.fr/session/abc" />,
    );

    expect(container.querySelectorAll(".qr-code-eye")).toHaveLength(3);
    expect(container.querySelectorAll(".qr-code-logo path")).toHaveLength(3);
  });

  it("leaves no module under the logo", () => {
    const { container } = render(
      <QrCode value="https://c-koi.fr/session/abc" />,
    );
    const [, , side] = container
      .querySelector(".qr-code")
      .getAttribute("viewBox")
      .split(" ")
      .map(Number);
    const centre = (side - 2) / 2;
    const modules = container
      .querySelector("path.qr-code-modules")
      .getAttribute("d");

    // The module that holds the centre of the code is not drawn.
    expect(modules).not.toContain(
      `M${Math.floor(centre)} ${Math.floor(centre)}h`,
    );
  });
});
