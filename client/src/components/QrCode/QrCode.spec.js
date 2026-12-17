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

  // Scanners find a code by the dark / light / dark pattern of its eyes.
  it("draws the centre of the eyes as dark as the modules", () => {
    const { container } = render(
      <QrCode value="https://c-koi.fr/session/abc" />,
    );

    container.querySelectorAll(".qr-code-eye").forEach((eye) => {
      expect(eye.classList.contains("qr-code-modules")).toBe(true);
    });
  });

  it("keeps a light margin of four modules around the code", () => {
    const { container } = render(
      <QrCode value="https://c-koi.fr/session/abc" />,
    );
    const [x, y, width, height] = container
      .querySelector(".qr-code")
      .getAttribute("viewBox")
      .split(" ")
      .map(Number);
    const background = container.querySelector(".qr-code-background");

    expect([x, y]).toEqual([-4, -4]);
    expect(width).toBe(height);
    ["x", "y", "width", "height"].forEach((name, index) => {
      expect(Number(background.getAttribute(name))).toBe(
        [x, y, width, height][index],
      );
    });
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
    const centre = (side - 8) / 2;
    const modules = container
      .querySelector("path.qr-code-modules")
      .getAttribute("d");

    // The module that holds the centre of the code is not drawn.
    expect(modules).not.toContain(
      `M${Math.floor(centre)} ${Math.floor(centre)}h`,
    );
  });
});
