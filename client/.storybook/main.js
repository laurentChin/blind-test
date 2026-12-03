export default {
  framework: "storybook-react-rsbuild",
  stories: ["../src/design-system/**/*.stories.@(js|jsx)"],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    // Forces :hover, :active and :focus-visible, for the stories that show a
    // state a pointer or the keyboard would otherwise have to bring about.
    "storybook-addon-pseudo-states",
  ],
};
