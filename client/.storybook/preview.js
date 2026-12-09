// Same global stylesheet as the app: fonts, legacy tokens, base styles and the
// design-system tokens.
import "@/index.css";

export default {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    options: {
      storySort: {
        // The plain Button leads its folder, ahead of the icon buttons that are
        // built on the same family; everything else keeps its default order.
        order: ["Design system", ["Buttons", ["Button", "*"], "*"], "*"],
      },
    },
  },
  tags: ["autodocs"],
};
