import { ICON_NAMES } from "@design-systems/Icon/Icon";
import ButtonIcon, {
  BUTTON_ICON_TONES,
} from "@design-systems/ButtonIcon/ButtonIcon";

// The buttons are made for the background their style names, so every story
// puts them on it rather than on the docs page.
const onDark = {
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-default)",
};
const onLight = {
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-surface)",
};
const row = { display: "flex", gap: "var(--gap-md)", flexWrap: "wrap" };

export default {
  title: "Design system/Buttons/ButtonIcon",
  component: ButtonIcon,
  argTypes: {
    icon: { control: "select", options: ICON_NAMES },
    label: { control: "text" },
    tone: { control: "inline-radio", options: BUTTON_ICON_TONES },
  },
  args: { icon: "close", label: "Fermer" },
  parameters: {
    docs: {
      description: {
        component:
          "An icon used as a button on its own (Figma: `Button/Icon`): a " +
          "round 40px disc carrying the icon. A native `<button>` whose " +
          "`label` is its accessible name. Hover, pressed and focus are " +
          "browser states, so none is a prop: hover the button, press it and " +
          "tab to it to see them. The hit area is 44 × 44 although the disc " +
          "is 40. Not for `Button`, `ButtonIconAdd` or `ButtonIconGameControl`, " +
          "which have their own states.",
      },
    },
  },
};

export const OnDark = {
  decorators: [
    (Story) => (
      <div style={onDark}>
        <Story />
      </div>
    ),
  ],
};

export const OnLight = {
  args: { tone: "on-light" },
  decorators: [
    (Story) => (
      <div style={onLight}>
        <Story />
      </div>
    ),
  ],
};

// The action icons the screens will use, on each background.
export const Settings = {
  args: { icon: "settings", label: "Ouvrir les réglages" },
  decorators: OnDark.decorators,
};

export const EveryIcon = {
  parameters: { controls: { disable: true } },
  render: () => (
    <>
      {BUTTON_ICON_TONES.map((tone) => (
        <div
          key={tone}
          style={{ ...(tone === "on-dark" ? onDark : onLight), ...row }}
        >
          {ICON_NAMES.map((icon) => (
            <ButtonIcon key={icon} icon={icon} label={icon} tone={tone} />
          ))}
        </div>
      ))}
    </>
  ),
};
