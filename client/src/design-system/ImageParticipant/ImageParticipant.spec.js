import React from "react";
import { render, screen } from "@testing-library/react";

import ImageParticipant, {
  PARTICIPANT_IDS,
} from "@design-systems/ImageParticipant/ImageParticipant";

describe("ImageParticipant", () => {
  it("offers the two roles of the Figma component set", () => {
    expect(PARTICIPANT_IDS).toEqual(["player", "host"]);
  });

  it.each(PARTICIPANT_IDS)("gives the %s its own asset", (participant) => {
    const { container } = render(
      <ImageParticipant participant={participant} />,
    );
    const image = container.querySelector("img");

    expect(image).toHaveAttribute("data-participant", participant);
    expect(image.getAttribute("src")).toContain(participant);
  });

  it("is decorative by default: the text beside it names the role", () => {
    const { container } = render(<ImageParticipant participant="host" />);

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("takes an accessible name where it stands alone", () => {
    render(<ImageParticipant participant="player" alt="Des joueurs" />);

    expect(
      screen.getByRole("img", { name: "Des joueurs" }),
    ).toBeInTheDocument();
  });
});
