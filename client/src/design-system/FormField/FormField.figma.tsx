import figma from "@figma/code-connect";
import FormField from "@design-system/FormField/FormField";

figma.connect(
  FormField,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=297-22664",
  {
    props: {
      label: figma.string("Label"),
      unit: figma.boolean("Show unit", {
        true: figma.string("Unit"),
        false: undefined,
      }),
    },
    // `State` (Default, Focus, Error) and `Content` (Empty, Filled) are not
    // mapped: focus is a browser state, the filled look follows the value, and
    // the error is the `error` message, written by the caller.
    example: ({ label, unit }) => (
      <FormField label={label} unit={unit} placeholder="Placeholder" />
    ),
  },
);
