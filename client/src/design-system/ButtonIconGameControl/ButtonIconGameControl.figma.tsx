import figma from "@figma/code-connect";
import ButtonIconGameControl from "@design-system/ButtonIconGameControl/ButtonIconGameControl";

figma.connect(
  ButtonIconGameControl,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2372-98395",
  {
    // `State` (Default, Hover, Pressed, Focus) is not mapped: those are browser
    // states handled in CSS. The icon is swapped on the instance, so the example
    // shows the default one.
    example: () => <ButtonIconGameControl icon="pause" label="Pause" />,
  },
);
