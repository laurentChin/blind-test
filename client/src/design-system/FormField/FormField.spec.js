import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import FormField from "@design-system/FormField/FormField";

describe("FormField", () => {
  it("names the input after its label", () => {
    render(<FormField label="Durée" />);

    const input = screen.getByRole("textbox", { name: "Durée" });

    expect(input.tagName).toBe("INPUT");
  });

  it("focuses the input when the label is clicked", () => {
    render(<FormField label="Durée" />);

    fireEvent.click(screen.getByText("Durée"));

    // jsdom does not move the focus on a label click, but the label points at
    // the input, which is what the browser follows.
    expect(screen.getByText("Durée")).toHaveAttribute(
      "for",
      screen.getByRole("textbox").id,
    );
  });

  it("uses the id it is given", () => {
    render(<FormField label="Durée" id="duration" />);

    expect(screen.getByRole("textbox")).toHaveAttribute("id", "duration");
    expect(screen.getByText("Durée")).toHaveAttribute("for", "duration");
  });

  it("lets the other native attributes through to the input", () => {
    render(
      <FormField label="Durée" name="duration" placeholder="30" required />,
    );

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("name", "duration");
    expect(input).toHaveAttribute("placeholder", "30");
    expect(input).toBeRequired();
  });

  it("shows the unit beside the field", () => {
    render(<FormField label="Durée" unit="secondes" />);

    expect(screen.getByText("secondes")).toBeInTheDocument();
  });

  it("has no unit unless it is given one", () => {
    const { container } = render(<FormField label="Durée" />);

    expect(container.querySelector(".form-field-unit")).toBeNull();
  });

  it("draws the icon of the field", () => {
    const { container } = render(<FormField label="Recherche" icon="search" />);

    expect(container.querySelector('[data-name="search"]')).toBeInTheDocument();
  });

  it("is valid, with no message, unless it has an error", () => {
    render(<FormField label="Durée" />);

    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error message, announced, and ties it to the input", () => {
    render(<FormField label="Durée" error="Entre 5 et 60 secondes" />);

    const input = screen.getByRole("textbox", { name: "Durée" });
    const message = screen.getByRole("alert");

    expect(message).toHaveTextContent("Entre 5 et 60 secondes");
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Entre 5 et 60 secondes");
  });

  it("clears a filled field with the cross, and only then", () => {
    render(<FormField label="Durée" defaultValue="30" />);

    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("has no cross while it is empty, error or not", () => {
    render(<FormField label="Durée" error="Obligatoire" />);

    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
  });

  it("is made for the dark background unless it is told otherwise", () => {
    const { container, rerender } = render(<FormField label="Durée" />);
    expect(container.firstChild).toHaveAttribute("data-tone", "onDark");

    rerender(<FormField label="Durée" tone="onLight" />);
    expect(container.firstChild).toHaveAttribute("data-tone", "onLight");
  });

  it("takes a class on its root, to size it", () => {
    const { container } = render(
      <FormField label="Durée" className="narrow" />,
    );

    expect(container.firstChild).toHaveClass("form-field", "narrow");
  });
});

describe("FormField stylesheet", () => {
  const css = fs.readFileSync(path.join(__dirname, "FormField.css"), "utf8");

  it("spaces the label, the field and the error by gap/xs, and the unit by gap/sm", () => {
    expect(css).toMatch(/\.form-field\s*\{[^}]*gap:\s*var\(--gap-xs\)/);
    expect(css).toMatch(/\.form-field-row\s*\{[^}]*gap:\s*var\(--gap-sm\)/);
  });

  it("writes the label as label/md, the unit and the error as caption", () => {
    expect(css).toMatch(
      /\.form-field-label\s*\{[^}]*font:\s*var\(--font-label-md\)/,
    );
    expect(css).toMatch(
      /\.form-field-unit\s*\{[^}]*font:\s*var\(--font-caption\)/,
    );
    expect(css).toMatch(
      /\.form-field-error\s*\{[^}]*font:\s*var\(--font-caption\)/,
    );
  });

  it("writes the label and the unit in the color of the background", () => {
    expect(css).toMatch(
      /\.form-field\s*\{[^}]*color:\s*var\(--color-text-on-dark\)/,
    );
    expect(css).toMatch(
      /\[data-tone="onLight"\]\s*\{[^}]*color:\s*var\(--color-text-on-light\)/,
    );
  });

  it("is 340px wide at most, a limit a screen can override", () => {
    expect(css).toMatch(
      /\.form-field\s*\{[^}]*--form-field-max-width:\s*340px/,
    );
    expect(css).toMatch(
      /\.form-field\s*\{[^}]*max-inline-size:\s*var\(--form-field-max-width\)/,
    );
  });

  it("is 160px wide at least, without overflowing a narrower place", () => {
    expect(css).toMatch(
      /\.form-field\s*\{[^}]*--form-field-min-width:\s*160px/,
    );
    expect(css).toMatch(
      /\.form-field\s*\{[^}]*min-inline-size:\s*min\(100%,\s*var\(--form-field-min-width\)\)/,
    );
  });

  it("makes the error bar 30 tall, on feedback/error", () => {
    expect(css).toMatch(/block-size:\s*var\(--size-30\)/);
    expect(css).toMatch(/background-color:\s*var\(--color-feedback-error\)/);
    expect(css).toMatch(/padding:\s*var\(--padding-2xs\) var\(--padding-xs\)/);
  });
});
