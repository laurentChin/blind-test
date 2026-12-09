import AvatarGrid from "@design-system/AvatarGrid/AvatarGrid";
import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";
import { AVATAR_IDS } from "@design-system/AvatarImage/AvatarImage";

// The grid sits on the white card; its width is the card's.
const card = (width) => ({
  inlineSize: width,
  maxInlineSize: "100%",
  backgroundColor: "var(--color-background-surface)",
});

// The first version shows 11 avatars, the "+" bringing one more.
const START_COUNT = 11;

const avatars = (count) =>
  AVATAR_IDS.slice(0, count).map((image, index) => (
    <AvatarSelectable
      key={image}
      name="avatar"
      image={image}
      label={`Avatar ${index + 1} sur ${count}`}
      defaultChecked={index === 1}
    />
  ));

export default {
  title: "Design system/Avatars and players/AvatarGrid",
  component: AvatarGrid,
  argTypes: {
    label: { control: "text" },
    addLabel: { control: "text" },
    onAdd: { control: false },
  },
  args: {
    label: "Avatar",
    addLabel: "Générer un nouvel avatar",
    onAdd: () => {},
  },
  render: (args) => (
    <div style={card("345px")}>
      <AvatarGrid {...args}>{avatars(START_COUNT)}</AvatarGrid>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          "The avatar selection grid (Figma: `Avatar/Grid`). It fills the " +
          "width of its parent and shows the fewest columns that keep the " +
          "cells between 64px and 90px, through container queries: there is " +
          "no size or column prop. The avatars share a `name` and form one " +
          'native radio group, in a `role="group"` named by `label`. The ' +
          '"+" is the last cell, shown when `onAdd` is given.',
      },
    },
  },
};

// Figma `Columns=4`: the mobile card, 345px wide, 74.25px cells.
export const Mobile = {};

// Figma `Columns=9`: the desktop card, 852px wide, 80.4px cells.
export const Desktop = {
  render: (args) => (
    <div style={card("852px")}>
      <AvatarGrid {...args}>{avatars(START_COUNT)}</AvatarGrid>
    </div>
  ),
};

// The cells keep to 90px at most: a wide place gets more columns, a narrow
// one fewer.
export const Widths = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--gap-xl)" }}>
      {["360px", "430px", "560px", "720px", "900px"].map((width) => (
        <div key={width} style={card(width)}>
          <AvatarGrid {...args}>{avatars(START_COUNT)}</AvatarGrid>
        </div>
      ))}
    </div>
  ),
};

// Every avatar there is, the "+" still last.
export const EveryAvatar = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div style={card("852px")}>
      <AvatarGrid {...args}>{avatars(AVATAR_IDS.length)}</AvatarGrid>
    </div>
  ),
};

// No `onAdd`: the "+" is left out, as when no avatar is left to bring.
export const WithoutAdd = {
  args: { onAdd: undefined },
};
