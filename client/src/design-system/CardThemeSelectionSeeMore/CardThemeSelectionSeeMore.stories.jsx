import CardThemeSelectionSeeMore from "@design-systems/CardThemeSelectionSeeMore/CardThemeSelectionSeeMore";

export default {
  title: "Design system/Cards/CardThemeSelectionSeeMore",
  component: CardThemeSelectionSeeMore,
  argTypes: {
    title: { control: "text" },
    selected: { control: "boolean" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Card closing the grid of themes (Figma: `Card/Theme selection see " +
          "more`). A `<button>`, announced with `aria-pressed` only when " +
          "`selected` is passed.",
      },
    },
  },
  // The card fills the width it is given: the stories give it the width of a
  // grid cell. The halo is white, so the backdrop is the dark one the cards are
  // drawn on.
  decorators: [
    (Story) => (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 160px)",
          padding: "var(--padding-lg)",
          backgroundColor: "var(--color-action-primary)",
        }}
      >
        <Story />
      </div>
    ),
  ],
};

export const Default = {};

export const Selected = { args: { selected: true } };

export const LongTitle = { args: { title: "Voir tous les autres thèmes" } };
