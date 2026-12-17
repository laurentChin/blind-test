import figma from "@figma/code-connect";
import Button from "@design-system/Button/Button";
import OverlayPopover from "@design-system/OverlayPopover/OverlayPopover";

figma.connect(
  OverlayPopover,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2118-37303",
  {
    props: {
      content: figma.string("Content"),
      position: figma.enum("Position", {
        Left: "left",
        Middle: "middle",
        Right: "right",
      }),
      action: figma.boolean("Show button", {
        true: <Button size="medium">Label</Button>,
        false: undefined,
      }),
    },
    example: ({ content, position, action }) => (
      <OverlayPopover position={position} action={action} onDismiss={() => {}}>
        {content}
      </OverlayPopover>
    ),
  },
);
