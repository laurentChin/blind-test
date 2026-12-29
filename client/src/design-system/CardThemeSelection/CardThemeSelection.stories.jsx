import { useState } from "react";

import CardThemeSelection, {
  LAYOUTS,
} from "@design-system/CardThemeSelection/CardThemeSelection";
import { THEME_IDS } from "@design-system/ImageTheme/ImageTheme";

const TITLES = {
  default: "Thème",
  disney: "Disney",
  disco: "Disco",
  eightiesNineties: "Années 80/90",
  tvSeries: "Séries télé",
  filmMusic: "Musique de films",
  frenchVariety: "Variété Française",
  rap: "Rap",
  electro: "Electro",
  rock: "Rock",
  summerHit: "Tube de l'été",
  reggae: "Reggae",
};

// The card fills the width it is given: the stories give it the width of the
// grid cell or of the settings row it sits in. The halo is white, so the
// backdrop is the dark one the cards are drawn on.
const frame = (layout) => ({
  display: "grid",
  gridTemplateColumns:
    layout === "horizontal"
      ? "minmax(0, 340px)"
      : "repeat(auto-fill, minmax(160px, 1fr))",
  gap: "var(--gap-md)",
  padding: "var(--padding-md)",
  backgroundColor: "var(--color-action-primary)",
});

export default {
  title: "Design system/Cards/CardThemeSelection",
  component: CardThemeSelection,
  argTypes: {
    theme: { control: "select", options: THEME_IDS },
    title: { control: "text" },
    layout: { control: "inline-radio", options: LAYOUTS },
    action: { control: "text" },
    selected: { control: "boolean" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Card carrying a music theme (Figma: `Card/Theme selection`). A " +
          "`<button>`: a toggle with `aria-pressed` in the grid of themes, " +
          "and in the `horizontal` layout the reminder of the chosen theme " +
          "with a pencil for its `action`, whose word is left to screen " +
          "readers.",
      },
    },
  },
  decorators: [
    (Story, { args }) => (
      <div style={frame(args.layout)}>
        <Story />
      </div>
    ),
  ],
};

export const Vertical = { args: { theme: "disco", title: "Disco" } };

export const VerticalSelected = {
  args: { theme: "disco", title: "Disco", selected: true },
};

export const Horizontal = {
  args: {
    layout: "horizontal",
    theme: "disco",
    title: "Disco",
    action: "Modifier",
  },
};

// Without an `action`, there is no pencil at the end of the row.
export const HorizontalWithoutAction = {
  args: { layout: "horizontal", theme: "disco", title: "Disco" },
};

export const HorizontalSelected = {
  args: { ...Horizontal.args, selected: true },
};

// One theme at a time, the way the grid uses the card.
export const ThemeGrid = {
  parameters: { controls: { disable: true } },
  render: () => {
    const [chosen, setChosen] = useState("disco");

    return THEME_IDS.map((theme) => (
      <CardThemeSelection
        key={theme}
        theme={theme}
        title={TITLES[theme]}
        selected={chosen === theme}
        onClick={() => setChosen(theme)}
      />
    ));
  },
};
