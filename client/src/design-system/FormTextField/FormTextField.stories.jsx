import { ICON_NAMES } from "@design-system/Icon/Icon";
import FormTextField from "@design-system/FormTextField/FormTextField";

// The field is a white box, made to sit on the dark game background.
export default {
  title: "Design system/Forms/FormTextField",
  component: FormTextField,
  argTypes: {
    icon: { control: "select", options: [undefined, ...ICON_NAMES] },
    invalid: { control: "boolean" },
    placeholder: { control: "text" },
    defaultValue: { control: "text" },
  },
  args: {
    "aria-label": "Recherche",
    icon: "search",
    placeholder: "Placeholder",
  },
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
          "The box of a text field (Figma: `Form/Text field`): an optional icon, " +
          "the text and a cross that clears it, which only shows while the field " +
          "is filled. A native `<input>`: any attribute goes through. Focus is a " +
          "browser state and there is no hover state. Used by `FormField`, which " +
          "adds the label, the unit and the error message — not for use alone.",
      },
    },
  },
};

export const Empty = {};

export const Filled = { args: { defaultValue: "Input" } };

export const Invalid = { args: { defaultValue: "Input", invalid: true } };
