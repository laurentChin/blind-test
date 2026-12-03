// Same global stylesheet as the app: fonts, legacy tokens, base styles and the
// design-system tokens.
import "@/index.css";

export default {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
  tags: ["autodocs"],
};
