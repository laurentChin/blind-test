import { useState } from "react";

import Button from "@design-system/Button/Button";
import OverlayPopover, {
  OVERLAY_POPOVER_POSITIONS,
} from "@design-system/OverlayPopover/OverlayPopover";

const surface = {
  display: "flex",
  justifyContent: "center",
  boxSizing: "border-box",
  minHeight: "100vh",
  padding: "var(--padding-lg)",
  backgroundColor: "var(--color-background-default)",
};

export default {
  title: "Design system/Overlays/OverlayPopover",
  component: OverlayPopover,
  argTypes: {
    position: { control: "select", options: OVERLAY_POPOVER_POSITIONS },
    scrim: { control: "boolean" },
    target: { control: false },
    children: { control: "text" },
    action: { control: false },
    onDismiss: { control: false },
  },
  args: {
    children: "Pour changer de source musicale, clique sur celle-ci.",
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      // Each in its own frame: an open popover is above the whole page.
      story: { inline: false, height: "300px" },
      description: {
        component:
          "Bubble pointing at an element of the screen (Figma: " +
          "`Overlay/Popover`). A native popover, closed by Escape, a click " +
          "outside or its button. Press the button it points at to see it " +
          "come in again.",
      },
    },
  },
  render: function Render(args) {
    const [isOpen, setIsOpen] = useState(true);
    const close = () => setIsOpen(false);

    return (
      <div style={surface}>
        <div
          className="story-target"
          style={{ alignSelf: "start", anchorName: "--story-target" }}
        >
          <Button
            variant="secondary"
            size="medium"
            onClick={() => setIsOpen(true)}
          >
            Afficher la bulle
          </Button>
        </div>
        {isOpen && (
          <OverlayPopover
            {...args}
            target=".story-target"
            style={{ positionAnchor: "--story-target" }}
            onDismiss={close}
            action={
              <Button size="medium" onClick={close}>
                C’est compris&nbsp;!
              </Button>
            }
          />
        )}
      </div>
    );
  },
};

export const Left = { args: { position: "left" } };

export const Middle = { args: { position: "middle" } };

export const Right = { args: { position: "right" } };

export const WithScrim = { args: { position: "middle", scrim: true } };
