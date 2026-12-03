import { createElement } from "react";

// Same global stylesheet as the app: fonts, legacy tokens, base styles and the
// design-system tokens.
import "@/index.css";

export default {
  // The design-system tokens are declared on `.design-system`, not `:root`
  // (see tokens/index.css), so every story renders inside it — as the screens
  // of the app do.
  decorators: [
    (Story) => createElement("div", { className: "design-system" }, Story()),
  ],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
  tags: ["autodocs"],
};
