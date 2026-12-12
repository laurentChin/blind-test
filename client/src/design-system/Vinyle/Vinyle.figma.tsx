import figma from "@figma/code-connect";
import Vinyle from "@design-system/Vinyle/Vinyle";

figma.connect(
  Vinyle,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2327-61549",
  {
    props: {
      type: figma.enum("State", {
        Guess: "guess",
        Timer: "timer",
        "Timer disabled": "timer-disabled",
        Reveal: "reveal",
        Disabled: "disabled",
      }),
      playing: figma.boolean("Show Soundbeat"),
    },
    example: ({ type, playing }) => <Vinyle type={type} playing={playing} />,
  },
);
