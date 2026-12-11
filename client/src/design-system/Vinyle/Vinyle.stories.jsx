import { useRef, useState } from "react";

import Vinyle, {
  VINYLE_SIZES,
  VINYLE_TYPES,
} from "@design-system/Vinyle/Vinyle";
// An album cover for the reveal story only: the game takes its covers from the
// music source. Kept as exported, 500px: enough for the large record (192px)
// on a dense screen, where a smaller copy looked blurred.
import demoCover from "@design-system/Vinyle/assets/demo-cover.jpg";

// The screens the record sits on: the game being played (gradient), or paused
// for the player (dark, with its halos). Either sets `isolation: isolate`, as
// every screen must for the circles to blend into its background. The padding
// leaves them room.
const SCREENS = ["game", "paused"];
const backdrop = (screen) => ({
  position: "relative",
  display: "grid",
  justifyItems: "center",
  gap: 120,
  padding: 100,
  isolation: "isolate",
  overflow: "hidden",
  background:
    screen === "paused"
      ? "var(--color-background-default)"
      : "var(--gradient-brand-2)",
});

// The three blurred halos of the dark screen (Figma: `Template/Screen 1`,
// `Background` layer of `Mauvaise réponse`), placed so that the record falls
// where it does on that screen. Story scenery: the screens will draw their own.
const DarkHalos = () => (
  <svg
    aria-hidden="true"
    width="1403.88"
    height="1737.08"
    viewBox="0 0 1403.88 1737.08"
    style={{
      position: "absolute",
      zIndex: -1,
      insetInlineStart: "calc(50% - 614px)",
      insetBlockStart: -761,
      pointerEvents: "none",
    }}
  >
    <defs>
      <filter
        id="dark-halo-pink"
        x="19.3"
        y="905.8"
        width="920.4"
        height="831.2"
        filterUnits="userSpaceOnUse"
      >
        <feGaussianBlur stdDeviation="125" />
      </filter>
      <filter
        id="dark-halo-cyan"
        x="0"
        y="682.7"
        width="1244.5"
        height="692.6"
        filterUnits="userSpaceOnUse"
      >
        <feGaussianBlur stdDeviation="62" />
      </filter>
      <filter
        id="dark-halo-blue"
        x="151.2"
        y="0"
        width="1252.7"
        height="1137.2"
        filterUnits="userSpaceOnUse"
      >
        <feGaussianBlur stdDeviation="177" />
      </filter>
    </defs>
    <ellipse
      cx="479.493"
      cy="1321.46"
      rx="141.81"
      ry="226.876"
      transform="rotate(-61.1144 479.493 1321.46)"
      fill="var(--color-brand-primary)"
      filter="url(#dark-halo-pink)"
    />
    <ellipse
      cx="622.266"
      cy="1029.02"
      rx="29.1372"
      ry="544.82"
      transform="rotate(-66.105 622.266 1029.02)"
      fill="var(--color-brand-secondary)"
      filter="url(#dark-halo-cyan)"
    />
    <ellipse
      cx="777.52"
      cy="568.609"
      rx="183.759"
      ry="293.989"
      transform="rotate(-61.1144 777.52 568.609)"
      fill="var(--color-brand-tertiary)"
      filter="url(#dark-halo-blue)"
    />
  </svg>
);

export default {
  title: "Design system/Game/Vinyle",
  component: Vinyle,
  argTypes: {
    type: { control: "inline-radio", options: VINYLE_TYPES },
    size: { control: "inline-radio", options: VINYLE_SIZES },
    playing: { control: "boolean" },
    screen: {
      control: "inline-radio",
      options: SCREENS,
      description:
        "The screen of the story behind the record — not a prop of the " +
        "component.",
    },
  },
  args: { type: "guess", size: "default", playing: false, screen: "game" },
  decorators: [
    (Story, { args }) => (
      <div style={backdrop(args.screen)}>
        {args.screen === "paused" && <DarkHalos />}
        <Story />
      </div>
    ),
  ],
  render: ({ screen: _screen, ...args }) => <Vinyle {...args} />,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The record at the centre of the game screen (Figma: `Vinyle`). " +
          "An image named after its state, not clickable. The screen behind " +
          "it must set `isolation: isolate` and no `transform`, or the sound " +
          "beat circles turn into flat white rings.",
      },
    },
  },
};

// Turn `playing` on for the rotation and the sound beat circles.
export const Guess = {};

// A countdown as a screen runs it. Changing its length or its type, or
// pressing the button, starts it over; once over, it stays at 0.
const CountdownDemo = ({ seconds, ...args }) => {
  const [run, setRun] = useState(0);

  return (
    <>
      <Vinyle
        {...args}
        countdown={{ seconds, id: `${run}-${seconds}-${args.type}` }}
      />
      <button type="button" onClick={() => setRun((count) => count + 1)}>
        Rejouer
      </button>
    </>
  );
};

export const Timer = {
  args: { type: "timer", seconds: 5 },
  argTypes: {
    type: { control: "inline-radio", options: ["timer", "timer-disabled"] },
    seconds: {
      control: "inline-radio",
      options: [5, 3],
      description:
        "The length of the countdown: 5 s before the game and to answer, 3 s " +
        "before the next track.",
    },
    playing: { control: false },
  },
  render: ({ screen: _screen, ...args }) => <CountdownDemo {...args} />,
};

export const Reveal = {
  args: {
    type: "reveal",
    coverSrc: demoCover,
    coverAlt: "Sehnsucht, Rammstein",
  },
};

// After a wrong answer, while the others are still looking.
export const Disabled = {
  args: { type: "disabled", screen: "paused" },
};

// The buzz, as a screen does it: stop the music, then scratch. A second press
// plays the music again.
const ScratchDemo = (args) => {
  const vinyle = useRef(null);
  const [playing, setPlaying] = useState(true);

  const buzz = () => {
    if (!playing) {
      setPlaying(true);
      return;
    }
    setPlaying(false);
    vinyle.current.scratch();
  };

  return (
    <>
      <Vinyle {...args} ref={vinyle} playing={playing} />
      <button type="button" onClick={buzz}>
        {playing ? "Buzz" : "Relancer la musique"}
      </button>
    </>
  );
};

export const Scratch = {
  argTypes: { type: { control: false }, playing: { control: false } },
  render: ({ screen: _screen, ...args }) => <ScratchDemo {...args} />,
};
