import Button, {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
} from "@design-system/Button/Button";
import Icon, { ICON_NAMES } from "@design-system/Icon/Icon";

// The icons are picked by name, `none` drawing nothing, and turned into the
// `<Icon>` the component takes.
const ICON_OPTIONS = ["none", ...ICON_NAMES];
const ICON_MAPPING = {
  none: undefined,
  ...Object.fromEntries(
    ICON_NAMES.map((name) => [name, <Icon key={name} name={name} />]),
  ),
};
const iconControl = {
  control: "select",
  options: ICON_OPTIONS,
  mapping: ICON_MAPPING,
};

// The button fills its parent, up to its own maximum width.
const backdrop = (onLight) => ({
  display: "grid",
  gap: "var(--gap-lg)",
  maxInlineSize: "calc(var(--size-64) * 5 + var(--padding-2xs) * 3)",
  padding: "var(--padding-lg)",
  backgroundColor: onLight
    ? "var(--color-background-surface)"
    : "var(--color-background-default)",
});

export default {
  title: "Design system/Buttons/Button",
  component: Button,
  argTypes: {
    variant: { control: "inline-radio", options: BUTTON_VARIANTS },
    size: { control: "inline-radio", options: BUTTON_SIZES },
    children: { control: "text" },
    iconLeft: iconControl,
    iconRight: iconControl,
    // A native attribute of the button, not a Figma property.
    type: { table: { disable: true } },
  },
  args: {
    variant: "primary",
    size: "large",
    children: "Label",
    iconLeft: "none",
    iconRight: "none",
  },
  // The primary face is the color of the game background: it only shows on a
  // light surface, the only one the shadow of the other styles shows on too.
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
          "An explicit action (Figma: `Button`), a native `<button>` named " +
          "by its label. `primary` is the main action of the screen, " +
          "`secondary` a complementary one, `destructive` cancels or stops " +
          "the game. `size` is `large` or `medium`. `iconLeft` and " +
          "`iconRight` take an `<Icon>`. Hover, pressed and focus are " +
          "browser states, so none is a prop; each hover turns the ring " +
          "once, unless reduced motion is asked for. It is never disabled.",
      },
    },
  },
};

export const Primary = { parameters: { onLight: true } };

export const Secondary = { args: { variant: "secondary" } };

export const Destructive = { args: { variant: "destructive" } };

export const Medium = {
  args: { size: "medium" },
  parameters: { onLight: true },
};

export const WithIcons = {
  args: { iconLeft: "add", iconRight: "chevron-right" },
  parameters: { onLight: true },
};

// The three states of the Figma component a pointer or the keyboard would
// otherwise have to bring about one at a time. The addon forces them on the
// button whose id it is given.
const STATES = [
  { state: "default", label: "Default" },
  { state: "hover", label: "Hover" },
  { state: "pressed", label: "Pressed" },
  { state: "focus", label: "Focus" },
];

// One button of each style in each state. Each story has ids of its own: the
// docs page renders them all together.
const statesStory = (prefix, parameters) => {
  const idOf = (variant, state) => `${prefix}-${variant}-${state}`;
  const ids = (state) =>
    BUTTON_VARIANTS.map((variant) => `#${idOf(variant, state)}`).join(", ");

  return {
    parameters: {
      ...parameters,
      controls: { disable: true },
      pseudo: {
        hover: ids("hover"),
        active: ids("pressed"),
        focusVisible: ids("focus"),
      },
    },
    render: (args) => (
      <>
        {STATES.flatMap(({ state, label }) =>
          BUTTON_VARIANTS.map((variant) => (
            <Button
              key={`${variant}-${state}`}
              id={idOf(variant, state)}
              variant={variant}
              size={args.size}
              iconLeft={args.iconLeft}
              iconRight={args.iconRight}
            >
              {label}
            </Button>
          )),
        )}
      </>
    ),
  };
};

export const States = statesStory("button", { onLight: false });

export const StatesOnLight = statesStory("button-on-light", { onLight: true });
