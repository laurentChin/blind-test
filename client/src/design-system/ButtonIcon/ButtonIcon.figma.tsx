import figma from "@figma/code-connect";
import ButtonIcon from "@design-systems/ButtonIcon/ButtonIcon";

figma.connect(
  ButtonIcon,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=4130-41013",
  {
    props: {
      // Keys are the Figma variant values. `State` (Default, Hover, Pressed,
      // Focus) is not mapped: those are browser states handled in CSS.
      tone: figma.enum("Style", {
        Dark: "on-dark",
        Light: "on-light",
      }),
    },
    // The `Icon` swap hands back an element where the prop takes a name, so the
    // example shows the default one, `close`; the label is the caller's.
    example: ({ tone }) => (
      <ButtonIcon icon="close" label="Fermer" tone={tone} />
    ),
  },
);
