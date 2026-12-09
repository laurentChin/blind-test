import AvatarImage, {
  AVATAR_IDS,
} from "@design-system/AvatarImage/AvatarImage";

// Avatars mostly sit on white.
const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, var(--size-64))",
  gap: "var(--gap-md)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-surface)",
};

export default {
  title: "Design system/Avatars and players/AvatarImage",
  component: AvatarImage,
  argTypes: {
    image: { control: "select", options: AVATAR_IDS },
    alt: { control: "text" },
  },
  args: { image: "fleur-bleue" },
  decorators: [
    (Story) => (
      <div style={{ ...grid, gridTemplateColumns: "var(--size-130)" }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "The round picture of a participant (Figma: `Avatar/Image`). It " +
          "fills the size of its parent. Decorative unless given an `alt`.",
      },
    },
  },
};

export const Default = {};

export const EveryAvatar = {
  parameters: { controls: { disable: true } },
  decorators: [
    (Story) => (
      <div style={grid}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <>
      {AVATAR_IDS.map((image) => (
        <AvatarImage key={image} image={image} />
      ))}
    </>
  ),
};
