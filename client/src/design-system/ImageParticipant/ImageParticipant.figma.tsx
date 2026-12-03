import figma from "@figma/code-connect";
import ImageParticipant from "@design-systems/ImageParticipant/ImageParticipant";

figma.connect(
  ImageParticipant,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=4157-40860",
  {
    props: {
      participant: figma.enum("Role", { Player: "player", Host: "host" }),
    },
    example: ({ participant }) => (
      <ImageParticipant participant={participant} />
    ),
  },
);
