import FormSwitch from "@design-system/FormSwitch/FormSwitch";

// The label is written for the game background, which is dark.
export default {
  title: "Design system/Forms/FormSwitch",
  component: FormSwitch,
  argTypes: {
    label: { control: "text" },
    defaultChecked: { control: "boolean" },
  },
  args: { label: "Musique d'ambiance", defaultChecked: true },
  decorators: [
    (Story) => (
      <div
        style={{
          maxInlineSize: "var(--layout-max-width)",
          padding: "var(--padding-lg)",
          backgroundColor: "var(--color-background-default)",
        }}
      >
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "An on/off switch (Figma: `Form/Switch`): a native " +
          '`<input type="checkbox" role="switch">` inside the `<label>` that ' +
          "names it, so the whole row is clickable. Selected is the `checked` " +
          "state of the input (`defaultChecked`, or `checked` + `onChange`), " +
          "not a prop of its own. Hover (a halo, desktop only), pressed " +
          "and focus are browser states, so none is a prop.",
      },
    },
  },
};

export const Selected = {};

export const NotSelected = { args: { defaultChecked: false } };

// The eight faces of the Figma component: selected or not, in each of its four
// states. A pointer or the keyboard would otherwise have to bring them about one
// at a time; the addon forces them on the input whose id it is given.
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
      hover: "#form-switch-hover-on, #form-switch-hover-off",
      active: "#form-switch-pressed-on, #form-switch-pressed-off",
      focusVisible: "#form-switch-focus-on, #form-switch-focus-off",
    },
  },
  render: () => (
    <div style={{ display: "grid", gap: "var(--gap-lg)" }}>
      {STATES.flatMap(({ state, label }) => [
        <FormSwitch
          key={`${state}-on`}
          id={`form-switch-${state}-on`}
          label={`${label}, selected`}
          defaultChecked
        />,
        <FormSwitch
          key={`${state}-off`}
          id={`form-switch-${state}-off`}
          label={`${label}, not selected`}
        />,
      ])}
    </div>
  ),
};
