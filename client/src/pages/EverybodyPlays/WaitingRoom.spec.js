import React from "react";
import { render } from "@testing-library/react";

import { WaitingRoom } from "@pages/EverybodyPlays/WaitingRoom";

jest.mock("@components/QrCode/QrCode", () => ({ QrCode: () => null }));

describe("<WaitingRoom />", () => {
  it("should write a single track in the singular", () => {
    const { getByText } = render(
      <WaitingRoom
        joinUrl="https://c-koi.fr/session/1"
        theme={{ name: "chansons disney" }}
        totalTracks={1}
        players={[]}
        onStart={() => {}}
      />,
    );

    expect(getByText("Thème : chansons disney - 1 titre")).toBeTruthy();
  });
});
