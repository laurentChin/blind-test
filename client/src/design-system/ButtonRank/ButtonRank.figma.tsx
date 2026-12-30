import figma from "@figma/code-connect";
import ButtonRank from "@design-system/ButtonRank/ButtonRank";

figma.connect(
  ButtonRank,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=4633-42186",
  {
    props: {
      // The first place is a variant of its own, for its crown. The `Rank` text
      // ("3e") is not mapped: the prop takes a number, so the example shows 3.
      rank: figma.enum("Place", { First: 1, Other: 3 }),
      tied: figma.boolean("Tied"),
    },
    // `State` (Default, Hover, Pressed, Focus) is not mapped: those are browser
    // states handled in CSS. The open list, drawn like Pressed, is the screen's
    // `aria-expanded`.
    example: ({ rank, tied }) => <ButtonRank rank={rank} tied={tied} />,
  },
);
