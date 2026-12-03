import figma from "@figma/code-connect";
import CardThemeSelectionSeeMore from "@design-systems/CardThemeSelectionSeeMore/CardThemeSelectionSeeMore";

figma.connect(
  CardThemeSelectionSeeMore,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=293-22136",
  {
    props: {
      title: figma.string("Title"),
      // Hover and Pressed are browser states handled in CSS.
      selected: figma.enum("State", { Selected: true }),
    },
    example: ({ title, selected }) => (
      <CardThemeSelectionSeeMore title={title} selected={selected} />
    ),
  },
);
