// An album cover for the reveal stories only: the game takes its covers from
// the music source. Kept as exported, 500px: enough for the large record
// (192px) on a dense screen, where a smaller copy looked blurred.
import { useRef, useState } from "react";

import demoCover from "@design-system/Vinyle/assets/demo-cover.jpg";
import Vinyle, {
  VINYLE_SIZES,
  VINYLE_TYPES,
} from "@design-system/Vinyle/Vinyle";

// The record sits on the game screen. `isolation: isolate` is what that screen
// must set for the circles to blend into its background. The padding leaves them
// room. `parameters.onDark` swaps the gradient for the dark screen.
const backdrop = (onDark) => ({
  position: "relative",
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: 180,
  padding: 100,
  isolation: "isolate",
  overflow: "hidden",
  background: onDark
    ? "var(--color-background-default)"
    : "var(--gradient-brand-2)",
});

// The three blurred halos of the dark screen (Figma: \`Template/Screen 1\`,
// \`Background\` layer of \`Mauvaise réponse\`), placed so that the record falls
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
  },
  args: { type: "guess", size: "default", playing: false },
  decorators: [
    (Story, { parameters }) => (
      <div style={backdrop(parameters.onDark)}>
        {parameters.onDark && <DarkHalos />}
        <Story />
      </div>
    ),
  ],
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

export const Guess = {};

// The values of the Figma frame: 6 seconds left, a ninth of the record covered.
const countdown = { seconds: 6.75, elapsed: 0.75 };

export const Timer = {
  args: { type: "timer", countdown },
};

export const TimerDisabled = {
  name: "Timer disabled",
  args: { type: "timer-disabled", countdown },
};

export const TimerOver = {
  name: "Timer disabled, over",
  args: { type: "timer-disabled", countdown: { seconds: 5, elapsed: 5 } },
};

export const Reveal = {
  args: {
    type: "reveal",
    coverSrc: demoCover,
    coverAlt: "Sehnsucht, Rammstein",
  },
};

export const Disabled = {
  args: { type: "disabled" },
};

export const Playing = {
  args: { playing: true },
};

export const PlayingOnDark = {
  name: "Playing, dark screen",
  args: { playing: true },
  parameters: { onDark: true },
};

export const Desktop = {
  parameters: { onDark: true, controls: { disable: true } },
  render: () => (
    <>
      <Vinyle size="large" playing />
      <Vinyle
        size="large"
        type="reveal"
        coverSrc={demoCover}
        coverAlt="Sehnsucht, Rammstein"
        playing
      />
    </>
  ),
};

// The buzz, as a screen would do it: stop the music, then scratch. The record
// plays again on a second press.
const ScratchDemo = () => {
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
    <div style={{ display: "grid", justifyItems: "center", gap: 120 }}>
      <Vinyle ref={vinyle} playing={playing} />
      <button type="button" onClick={buzz}>
        {playing ? "Buzz" : "Relancer la musique"}
      </button>
    </div>
  );
};

export const Scratch = {
  parameters: { controls: { disable: true } },
  render: () => <ScratchDemo />,
};
