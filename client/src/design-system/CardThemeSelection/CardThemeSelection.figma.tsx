import figma from "@figma/code-connect";
import CardThemeSelection from "@design-system/CardThemeSelection/CardThemeSelection";

figma.connect(
  CardThemeSelection,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=293-21859",
  {
    props: {
      layout: figma.enum("Layout", {
        Vertical: "vertical",
        Horizontal: "horizontal",
      }),
      title: figma.string("Title"),
      // The node draws a pencil behind a boolean; the code takes the word
      // that names it.
      action: figma.boolean("Show edit", {
        true: "Modifier",
        false: undefined,
      }),
      // Hover and Pressed are browser states handled in CSS.
      selected: figma.enum("State", { Selected: true }),
      // The theme rides on the nested image the node exposes.
      image: figma.nestedProps("Image/Theme", {
        theme: figma.enum("Theme", {
          Default: "default",
          Disney: "disney",
          Disco: "disco",
          "Années 80/90": "eightiesNineties",
          "Séries télé": "tvSeries",
          "Musique de films": "filmMusic",
          "Variété Française": "frenchVariety",
          Rap: "rap",
          Electro: "electro",
          Rock: "rock",
          "Tube de l'été": "summerHit",
          Reggae: "reggae",
        }),
      }),
    },
    example: ({ layout, title, action, selected, image }) => (
      <CardThemeSelection
        theme={image.theme}
        title={title}
        layout={layout}
        action={action}
        selected={selected}
      />
    ),
  },
);
