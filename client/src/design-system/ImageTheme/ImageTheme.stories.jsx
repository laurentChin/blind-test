import ImageTheme, {
  THEME_IDS,
  THEME_SIZES,
} from "@design-systems/ImageTheme/ImageTheme";

const row = {
  display: "flex",
  gap: "var(--gap-md)",
  flexWrap: "wrap",
  alignItems: "center",
};

export default {
  title: "Design system/Images/ImageTheme",
  component: ImageTheme,
  argTypes: {
    theme: { control: "select", options: THEME_IDS },
    size: { control: "inline-radio", options: THEME_SIZES },
    alt: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Illustration of a music theme (Figma: `Image/Theme`). Decorative " +
          "unless given an `alt`. Sized on the `md`, `xl` (default) or `2xl` " +
          "step of the image scale.",
      },
    },
  },
};

export const Default = { args: { theme: "default" } };

export const EveryTheme = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={row}>
      {THEME_IDS.map((theme) => (
        <ImageTheme key={theme} theme={theme} />
      ))}
    </div>
  ),
};

export const EverySize = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={row}>
      {THEME_SIZES.map((size) => (
        <ImageTheme key={size} theme="disco" size={size} />
      ))}
    </div>
  ),
};
