import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";
import { AVATAR_IDS } from "@design-system/AvatarImage/AvatarImage";

const backdrop = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--gap-lg)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-surface)",
};

// Each avatar takes the width of its cell, as it does in the grid.
const cell = (size = "var(--size-64)") => ({ inlineSize: size });

// The avatars of a grid are the radios of one group.
const group = (props) => (
  <div role="radiogroup" aria-label="Avatar" style={backdrop} {...props} />
);

export default {
  title: "Design system/Avatars and players/AvatarSelectable",
  component: AvatarSelectable,
  argTypes: {
    image: { control: "select", options: AVATAR_IDS },
    label: { control: "text" },
    checked: { control: "boolean" },
  },
  args: { image: "fleur-bleue", label: "Fleur bleue", checked: false },
  render: ({ checked, ...args }) => (
    <div style={backdrop}>
      <div style={cell()}>
        {/* Keyed on `checked`: the radio is uncontrolled here. */}
        <AvatarSelectable
          key={String(checked)}
          name="avatar"
          defaultChecked={checked}
          {...args}
        />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          "The avatar of the selection grid (Figma: `Avatar/Selectable`). A " +
          "native radio: the avatars of a grid share a `name` and sit in a " +
          '`role="radiogroup"`, so the browser gives one tab stop and the ' +
          "arrow keys. `label` is its accessible name. Its width is fluid, " +
          "between 64px and 90px. Hover, pressed and focus are browser " +
          "states, so none is a prop. Each hover turns its ring once, unless " +
          "reduced motion is asked for.",
      },
    },
  },
};

export const Default = {};

export const Selected = { args: { checked: true } };

export const Large = {
  render: ({ checked, ...args }) => (
    <div style={backdrop}>
      <div style={cell("var(--size-90)")}>
        <AvatarSelectable name="avatar" defaultChecked={checked} {...args} />
      </div>
    </div>
  ),
};

// The five states of the Figma component, which a pointer or the keyboard would
// otherwise have to bring about one at a time. The addon forces them on the
// elements the selectors name.
const STATES = [
  { state: "default", label: "Default" },
  { state: "hover", label: "Hover" },
  { state: "pressed", label: "Pressed" },
  { state: "selected", label: "Selected", checked: true },
  { state: "focus", label: "Focus" },
];

export const States = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: "#avatar-selectable-hover label",
      active: "#avatar-selectable-pressed label",
      focusVisible: "#avatar-selectable-focus input",
    },
  },
  render: () =>
    group({
      children: STATES.map(({ state, label, checked }) => (
        <div key={state} id={`avatar-selectable-${state}`} style={cell()}>
          <AvatarSelectable
            name={`avatar-selectable-${state}`}
            image="fleur-bleue"
            label={label}
            defaultChecked={checked}
          />
        </div>
      )),
    }),
};

export const EveryAvatar = {
  parameters: { controls: { disable: true } },
  render: () =>
    group({
      children: AVATAR_IDS.map((image) => (
        <div key={image} style={cell()}>
          <AvatarSelectable name="avatar" image={image} label={image} />
        </div>
      )),
    }),
};
