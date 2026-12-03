import { MUSIC_PROVIDER_IDS } from "@design-systems/LogoMusicProvider/LogoMusicProvider";
import NavigationTopBar from "@design-systems/NavigationTopBar/NavigationTopBar";

const action = (icon, label) => ({ icon, label, onClick: () => {} });

export default {
  title: "Design system/Navigation/NavigationTopBar",
  component: NavigationTopBar,
  argTypes: {
    musicProvider: {
      control: "select",
      options: [undefined, ...MUSIC_PROVIDER_IDS],
    },
    action: { control: "object" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Bar at the top of the screens (Figma: `Navigation/Top bar`). A " +
          "`<header>` with the app logo and an optional `ButtonIcon`, whose " +
          "`label` is its accessible name. `musicProvider` shows the " +
          "connection status in place of the button.",
      },
    },
  },
};

export const Settings = {
  args: { action: action("settings", "Ouvrir les réglages") },
};

export const Close = { args: { action: action("close", "Fermer") } };

export const WithoutAction = {};

export const MusicConnected = { args: { musicProvider: "spotify" } };
