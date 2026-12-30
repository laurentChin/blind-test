import ButtonRank from "@design-system/ButtonRank/ButtonRank";

// The pill blends into what is behind it, so every story puts it on the game
// gradient rather than on the docs page.
const onGame = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "var(--gap-lg)",
  padding: "var(--padding-lg)",
  background: "var(--gradient-brand-2)",
  color: "var(--color-text-on-dark)",
  font: "var(--font-body-md)",
};
const row = { display: "flex", alignItems: "center", gap: "var(--gap-md)" };

export default {
  title: "Design system/Buttons/ButtonRank",
  component: ButtonRank,
  argTypes: {
    rank: { control: { type: "number", min: 1 } },
    tied: { control: "boolean" },
  },
  args: { rank: 3, tied: false },
  decorators: [
    (Story) => (
      <div style={onGame}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "A player's rank, and the way into the ranking (Figma: " +
          "`Button/Rank`). A native `<button>` named after the rank and what " +
          "it opens, with `aria-haspopup`; the screen passes `aria-expanded`. " +
          "The first place, shared or not, gets a crown. Hover, pressed and " +
          "focus are browser states, so none is a prop. The hit area is 44px " +
          "high although the pill is 30px. Its background blends into what is " +
          "behind it: an ancestor with a transform, an opacity or a `z-index` " +
          "of its own would cut it off.",
      },
    },
  },
};

export const OtherPlace = {};

export const FirstPlace = {
  args: { rank: 1 },
};

export const Places = {
  parameters: { controls: { disable: true } },
  render: () => (
    <>
      {[false, true].map((tied) => (
        <div key={String(tied)} style={row}>
          {[1, 2, 3, 12].map((rank) => (
            <ButtonRank key={rank} rank={rank} tied={tied} />
          ))}
        </div>
      ))}
    </>
  ),
};

// Every look of the pill, which a pointer or the keyboard would otherwise have
// to bring about one at a time. The addon forces the browser's states on the
// buttons whose id it is given; the open list is a real attribute.
const STATES = [
  { state: "rest", label: "Repos" },
  { state: "hover", label: "Survol" },
  { state: "pressed", label: "Appui" },
  { state: "focus", label: "Focus clavier" },
  {
    state: "expanded",
    label: "Liste ouverte",
    props: { "aria-expanded": true },
  },
];
const RANKS = [3, 1];
const idOf = (state, rank) => `button-rank-${state}-${rank}`;
const forced = (state) => RANKS.map((rank) => `#${idOf(state, rank)}`);

export const States = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: forced("hover"),
      active: forced("pressed"),
      focusVisible: forced("focus"),
    },
  },
  render: () => (
    <>
      {STATES.map(({ state, label, props }) => (
        <div key={state} style={row}>
          {RANKS.map((rank) => (
            <ButtonRank
              key={rank}
              id={idOf(state, rank)}
              rank={rank}
              {...props}
            />
          ))}
          <span>{label}</span>
        </div>
      ))}
    </>
  ),
};
