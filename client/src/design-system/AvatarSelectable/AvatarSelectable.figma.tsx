import figma from "@figma/code-connect";
import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";

figma.connect(
  AvatarSelectable,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2043-29783",
  {
    props: {
      checked: figma.enum("State", { Selected: true }),
    },
    example: ({ checked }) => (
      <AvatarSelectable
        name="avatar"
        image="fleur-bleue"
        label="Fleur bleue"
        checked={checked}
        onChange={() => {}}
      />
    ),
  },
);
