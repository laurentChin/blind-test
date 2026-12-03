import { useState } from "react";

import CardGameSelection from "@design-systems/CardGameSelection/CardGameSelection";
import ImageParticipant, {
  PARTICIPANT_IDS,
} from "@design-systems/ImageParticipant/ImageParticipant";

const COPY = {
  player: { title: "Jouer", text: "Rejoins une partie" },
  host: { title: "Animer", text: "Lance une partie" },
};

// The cards are made for the dark background, at the 345px the node is drawn
// at or less.
const stack = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 345px)",
  gap: "var(--gap-xl)",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-default)",
};

export default {
  title: "Design system/Cards/CardGameSelection",
  component: CardGameSelection,
  argTypes: {
    image: { control: false },
    title: { control: "text" },
    text: { control: "text" },
    selected: { control: "boolean" },
  },
  args: { ...COPY.player, image: <ImageParticipant participant="player" /> },
  parameters: {
    docs: {
      description: {
        component:
          "Card picking a side of the game (Figma: `Card/Game selection`). A " +
          "`<button>` with `aria-pressed`: hover, pressed and focus are " +
          "browser states, so `selected` is its only state prop.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={stack}>
        <Story />
      </div>
    ),
  ],
};

export const Player = {};

export const Host = {
  args: { ...COPY.host, image: <ImageParticipant participant="host" /> },
};

export const Selected = { args: { selected: true } };

// The states of the Figma component, which a pointer or the keyboard would
// otherwise have to bring about one at a time. The addon forces them on the
// cards whose id it is given.
export const States = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: ["#card-game-hover"],
      active: ["#card-game-pressed"],
      focusVisible: ["#card-game-focus", "#card-game-selected-focus"],
    },
  },
  render: (args) => (
    <>
      <CardGameSelection {...args} title="Default" />
      <CardGameSelection {...args} id="card-game-hover" title="Hover" />
      <CardGameSelection {...args} id="card-game-pressed" title="Pressed" />
      <CardGameSelection {...args} title="Selected" selected />
      <CardGameSelection {...args} id="card-game-focus" title="Focus" />
      <CardGameSelection
        {...args}
        id="card-game-selected-focus"
        title="Selected, focus"
        selected
      />
    </>
  ),
};

// One side at a time, the way a screen uses the cards.
export const SingleSelection = {
  parameters: { controls: { disable: true } },
  render: () => {
    const [chosen, setChosen] = useState("player");

    return PARTICIPANT_IDS.map((participant) => (
      <CardGameSelection
        key={participant}
        {...COPY[participant]}
        image={<ImageParticipant participant={participant} />}
        selected={chosen === participant}
        onClick={() => setChosen(participant)}
      />
    ));
  },
};
