import type { ReactNode } from "react";
import figma from "@figma/code-connect";
import Button from "@design-system/Button/Button";

figma.connect(
  Button,
  "https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=200-8792",
  {
    props: {
      label: figma.string("Label"),
      variant: figma.enum("Type", {
        Primary: "primary",
        Secondary: "secondary",
        Destructive: "destructive",
      }),
      // By value, like the size tokens: Large is 64, Medium 48.
      size: figma.enum("Size", { Large: "64", Medium: "48" }),
      // The icons are optional swaps: absent, the prop is left out.
      iconLeft: figma.boolean("Show icon left", {
        true: figma.instance<ReactNode>("Icon left"),
        false: undefined,
      }),
      iconRight: figma.boolean("Show icon right", {
        true: figma.instance<ReactNode>("Icon right"),
        false: undefined,
      }),
    },
    // `State` (Default, Hover, Pressed, Focus) is not mapped: those are browser
    // states handled in CSS.
    example: ({ label, variant, size, iconLeft, iconRight }) => (
      <Button
        variant={variant}
        size={size}
        iconLeft={iconLeft}
        iconRight={iconRight}
      >
        {label}
      </Button>
    ),
  },
);
