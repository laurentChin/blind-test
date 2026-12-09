import ButtonIconAdd from "@design-system/ButtonIconAdd/ButtonIconAdd";

// The button sits in the avatar grid, on the white card.
const backdrop = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--gap-lg)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-surface)",
};

// The button takes the width of its cell, as it does in the grid.
const cell = (size = "var(--size-64)") => ({ inlineSize: size });

export default {
  title: "Design system/Buttons/ButtonIconAdd",
  component: ButtonIconAdd,
  argTypes: { label: { control: "text" } },
  args: { label: "Générer un nouvel avatar" },
  render: (args) => (
    <div style={backdrop}>
      <div style={cell()}>
        <ButtonIconAdd {...args} />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'The "+" button of the avatar grid (Figma: `Button/Icon/Add`), ' +
          "with the same size and states as `AvatarSelectable`. A native " +
          "`<button>` whose `label` is its accessible name. Its width is " +
          "fluid, between 64px and 90px. Hover, pressed and focus are " +
          "browser states, so none is a prop. Each hover turns its ring " +
          "once, unless reduced motion is asked for.",
      },
    },
  },
};

export const Default = {};

export const Large = {
  render: (args) => (
    <div style={backdrop}>
      <div style={cell("var(--size-90)")}>
        <ButtonIconAdd {...args} />
      </div>
    </div>
  ),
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

export const States = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: "#button-icon-add-hover",
      active: "#button-icon-add-pressed",
      focusVisible: "#button-icon-add-focus",
    },
  },
  render: () => (
    <div style={backdrop}>
      {STATES.map(({ state, label }) => (
        <div key={state} style={cell()}>
          <ButtonIconAdd id={`button-icon-add-${state}`} label={label} />
        </div>
      ))}
    </div>
  ),
};
