import figma from "@figma/code-connect";
import AvatarImage from "@design-system/AvatarImage/AvatarImage";

figma.connect(
  AvatarImage,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=2034-29436",
  {
    props: {
      image: figma.enum("Image", {
        "arcs-bleu": "arcs-bleu",
        "barres-cyan": "barres-cyan",
        "carres-magenta": "carres-magenta",
        "cercles-bleu": "cercles-bleu",
        "chevrons-cyan": "chevrons-cyan",
        "etoile-bleue": "etoile-bleue",
        "fleur-bleue": "fleur-bleue",
        "losange-orange": "losange-orange",
        "losange-rose": "losange-rose",
        "losange-vert": "losange-vert",
        "lotus-rose": "lotus-rose",
        "rayures-rose": "rayures-rose",
        "soleil-orange": "soleil-orange",
        "triangle-violet": "triangle-violet",
        "vagues-magenta": "vagues-magenta",
        "vagues-vert": "vagues-vert",
      }),
    },
    example: ({ image }) => <AvatarImage image={image} />,
  },
);
