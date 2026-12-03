import type { ReactNode } from "react";
import figma from "@figma/code-connect";
import CardGameSelection from "@design-systems/CardGameSelection/CardGameSelection";

figma.connect(
  CardGameSelection,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=199-8746",
  {
    props: {
      image: figma.instance<ReactNode>("Image"),
      // The title and text ride on the nested content the node exposes.
      content: figma.nestedProps("Card/Text content", {
        title: figma.string("Title"),
        text: figma.string("Text"),
      }),
      // Hover and Pressed are browser states handled in CSS, so Selected is
      // the only value of `State` that reaches the props.
      selected: figma.enum("State", { Selected: true }),
    },
    example: ({ image, content, selected }) => (
      <CardGameSelection
        image={image}
        title={content.title}
        text={content.text}
        selected={selected}
      />
    ),
  },
);
