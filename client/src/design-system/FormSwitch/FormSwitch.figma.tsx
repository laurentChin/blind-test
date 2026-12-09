import figma from "@figma/code-connect";
import FormSwitch from "@design-system/FormSwitch/FormSwitch";

figma.connect(
  FormSwitch,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2195-15722",
  {
    props: {
      // `Selected` is the checked state of the input, not a prop of the component.
      defaultChecked: figma.enum("Selected", { True: true, False: false }),
    },
    example: ({ defaultChecked }) => (
      <FormSwitch label="Label" defaultChecked={defaultChecked} />
    ),
  },
);
