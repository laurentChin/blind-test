import figma from "@figma/code-connect";
import NavigationTopBar from "@design-systems/NavigationTopBar/NavigationTopBar";

const NODE_URL =
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=157-5741";

// The two states take different props, so each variant has its own mapping.
figma.connect(NavigationTopBar, NODE_URL, {
  variant: { State: "Default" },
  props: {
    // The `Icon` swap yields an element, while the prop takes the name of the
    // icon: the example shows the default one, `settings` (or `close`).
    action: figma.boolean("Show icons", {
      true: {
        icon: "settings",
        label: "Ouvrir les réglages",
        onClick: () => {},
      },
      false: undefined,
    }),
  },
  example: ({ action }) => <NavigationTopBar action={action} />,
});

figma.connect(NavigationTopBar, NODE_URL, {
  variant: { State: "Music connected" },
  props: {
    logo: figma.nestedProps("Logo/Music provider", {
      provider: figma.enum("Provider", {
        Spotify: "spotify",
        Deezer: "deezer",
        "Apple Music": "appleMusic",
        YouTube: "youtubeMusic",
      }),
    }),
  },
  example: ({ logo }) => <NavigationTopBar musicProvider={logo.provider} />,
});
