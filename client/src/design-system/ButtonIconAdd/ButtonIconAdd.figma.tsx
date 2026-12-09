import figma from "@figma/code-connect";
import ButtonIconAdd from "@design-system/ButtonIconAdd/ButtonIconAdd";

figma.connect(
  ButtonIconAdd,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2041-29531",
  {
    example: () => <ButtonIconAdd label="Générer un nouvel avatar" />,
  },
);
