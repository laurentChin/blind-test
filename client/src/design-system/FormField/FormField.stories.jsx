import { ICON_NAMES } from "@design-system/Icon/Icon";
import FormField, {
  FORM_FIELD_TONES,
} from "@design-system/FormField/FormField";

const onDark = {
  maxInlineSize: "var(--layout-max-width)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-default)",
};
const onLight = {
  maxInlineSize: "var(--layout-max-width)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-surface)",
};

export default {
  title: "Design system/Forms/FormField",
  component: FormField,
  argTypes: {
    label: { control: "text" },
    error: { control: "text" },
    unit: { control: "text" },
    icon: { control: "select", options: [undefined, ...ICON_NAMES] },
    tone: { control: "inline-radio", options: FORM_FIELD_TONES },
    placeholder: { control: "text" },
    defaultValue: { control: "text" },
  },
  args: {
    label: "Label",
    icon: "search",
    placeholder: "Placeholder",
    defaultValue: "Input",
  },
  decorators: [
    (Story) => (
      <div style={onDark}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "A complete field (Figma: `Form/Form field`): a label, a text field, an " +
          "optional unit and an error message. A native `<label for>` and " +
          "`<input>`, so the browser handles typing and focus. The empty or " +
          "filled look follows the value, focus is a browser state and there is " +
          "no hover state; `error` is the only state, and it is announced and " +
          "tied to the input. The cross shows only while the field is filled. " +
          "It fills its parent up to 340px (`--form-field-max-width`).",
      },
    },
  },
};

export const Filled = {};

export const Empty = { args: { defaultValue: "" } };

export const WithError = { args: { error: "Error text" } };

export const EmptyWithError = {
  args: { defaultValue: "", error: "Error text" },
};

// A message too long for one line: the error bar grows with it.
export const LongError = {
  args: {
    error: "Pas assez de titres pour ce thème : choisis-en moins.",
  },
};

// A short numeric value: the field hugs, 80px at the least.
export const WithUnit = {
  args: {
    icon: undefined,
    label: "Durée",
    unit: "secondes",
    defaultValue: "30",
  },
  render: (args) => <FormField {...args} />,
};

// The field and the error bar stop together at 340px in a wide parent, and
// shrink with a narrow one. The dashed lines are the edges of the parents.
export const MaxWidth = {
  args: { error: "Error text" },
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--gap-lg)" }}>
      {[
        { label: "In a wide parent", inlineSize: "100%" },
        { label: "In a 240px parent", inlineSize: "240px" },
      ].map(({ label, inlineSize }) => (
        <div
          key={label}
          style={{
            inlineSize,
            outline:
              "var(--border-width-default) dashed var(--color-text-on-dark)",
          }}
        >
          <FormField {...args} label={label} />
        </div>
      ))}
    </div>
  ),
};

// On a white card the label goes dark.
export const OnLight = {
  args: { tone: "onLight" },
  decorators: [
    (Story) => (
      <div style={onLight}>
        <Story />
      </div>
    ),
  ],
};

// The six faces of the Figma component: default, focus and error, filled or
// empty. Focus is a browser state, so the addon forces it on the field.
export const States = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      focusWithin: [
        "#form-field-focus-filled-box .form-text-field",
        "#form-field-focus-empty-box .form-text-field",
      ],
    },
  },
  render: () => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
        gap: "var(--gap-lg)",
      }}
    >
      <FormField label="Default, filled" icon="search" defaultValue="Input" />
      <FormField
        label="Default, empty"
        icon="search"
        placeholder="Placeholder"
      />
      <div id="form-field-focus-filled-box">
        <FormField label="Focus, filled" icon="search" defaultValue="Input" />
      </div>
      <div id="form-field-focus-empty-box">
        <FormField
          label="Focus, empty"
          icon="search"
          placeholder="Placeholder"
        />
      </div>
      <FormField
        label="Error, filled"
        icon="search"
        defaultValue="Input"
        error="Error text"
      />
      <FormField
        label="Error, empty"
        icon="search"
        placeholder="Placeholder"
        error="Error text"
      />
    </div>
  ),
};
