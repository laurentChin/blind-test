import ButtonIconGameControl, {
  GAME_CONTROL_ICONS,
} from "@design-system/ButtonIconGameControl/ButtonIconGameControl";

// The buttons sit on the game screen, which is dark, so the stories put them on
// it rather than on the docs page. `parameters.onLight` swaps it for a light
// surface, the only one their shadow shows on.
const backdrop = (onLight) => ({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--gap-lg)",
  padding: "var(--padding-lg)",
  backgroundColor: onLight
    ? "var(--color-background-surface)"
    : "var(--color-background-default)",
});

export default {
  title: "Design system/Buttons/ButtonIconGameControl",
  component: ButtonIconGameControl,
  argTypes: {
    icon: { control: "inline-radio", options: GAME_CONTROL_ICONS },
    label: { control: "text" },
  },
  args: { icon: "pause", label: "Pause" },
  decorators: [
    (Story, { parameters }) => (
      <div style={backdrop(parameters.onLight)}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "A control of the music during a game (Figma: " +
          "`Button/Icon/GameControl`): a round 56px button. A native " +
          "`<button>` whose `label` is its accessible name. It holds no " +
          "state: the parent swaps `icon` and `label` between pause and play. " +
          "Hover, pressed and focus are browser states, so none is a prop. " +
          "Each hover turns its ring once, unless reduced motion is asked for.",
      },
    },
  },
};

export const Pause = {};

export const Play = {
  args: { icon: "play", label: "Reprendre" },
};

export const Skip = {
  args: { icon: "skip", label: "Passer au titre suivant" },
};

// The four states of the Figma component, which a pointer or the keyboard would
// otherwise have to bring about one at a time. The addon forces them on the
// button whose id it is given.
const STATES = [
  { state: "default", label: "Default" },
  { state: "hover", label: "Hover" },
  { state: "pressed", label: "Pressed" },
  { state: "focus", label: "Focus" },
];
// Each story has ids of its own: the docs page renders them all together.
const statesStory = (prefix, parameters) => {
  const idOf = (state) => `${prefix}-${state}`;

  return {
    parameters: {
      ...parameters,
      controls: { disable: true },
      pseudo: {
        hover: `#${idOf("hover")}`,
        active: `#${idOf("pressed")}`,
        focusVisible: `#${idOf("focus")}`,
      },
    },
    render: () => (
      <>
        {STATES.map(({ state, label }) => (
          <ButtonIconGameControl
            key={state}
            id={idOf(state)}
            icon="pause"
            label={label}
          />
        ))}
      </>
    ),
  };
};

export const States = statesStory("button-icon-game-control");

export const StatesOnLight = statesStory("button-icon-game-control-on-light", {
  onLight: true,
});
