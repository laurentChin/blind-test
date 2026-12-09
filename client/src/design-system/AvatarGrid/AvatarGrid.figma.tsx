import figma from "@figma/code-connect";
import AvatarGrid from "@design-system/AvatarGrid/AvatarGrid";
import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";

// `Columns` (4 on the mobile card, 9 on the desktop one) is not a prop: the
// columns follow the width of the parent, through container queries.
figma.connect(
  AvatarGrid,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=4013-40613",
  {
    example: () => (
      <AvatarGrid
        label="Avatar"
        addLabel="Générer un nouvel avatar"
        onAdd={() => {}}
      >
        <AvatarSelectable
          name="avatar"
          image="fleur-bleue"
          label="Avatar 1 sur 11"
        />
      </AvatarGrid>
    ),
  },
);
