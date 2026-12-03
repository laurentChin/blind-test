import figma from "@figma/code-connect";
import ImageTheme from "@design-systems/ImageTheme/ImageTheme";

figma.connect(
  ImageTheme,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=297-22324",
  {
    props: {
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
    },
    example: ({ theme }) => <ImageTheme theme={theme} />,
  },
);
