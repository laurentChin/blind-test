import ImageParticipant, {
  PARTICIPANT_IDS,
} from "@design-systems/ImageParticipant/ImageParticipant";

const row = { display: "flex", gap: "var(--gap-md)", flexWrap: "wrap" };

export default {
  title: "Design system/Images/ImageParticipant",
  component: ImageParticipant,
  argTypes: {
    participant: { control: "inline-radio", options: PARTICIPANT_IDS },
    alt: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Illustration of a side of the game (Figma: `Image/Participant`, " +
          "whose `Role` is `participant` here). Decorative unless given an " +
          "`alt`.",
      },
    },
  },
};

export const Player = { args: { participant: "player" } };

export const Host = { args: { participant: "host" } };

export const EveryParticipant = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={row}>
      {PARTICIPANT_IDS.map((participant) => (
        <ImageParticipant key={participant} participant={participant} />
      ))}
    </div>
  ),
};
