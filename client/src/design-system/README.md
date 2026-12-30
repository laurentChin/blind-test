# Design system

Home of the reusable UI primitives of the client, built from the **COMPONENTS** section of the
[Figma file](https://www.figma.com/design/xMZfJlAcIUSF0m3glBlrG3/App-blind-test-Final?node-id=228-24238).

This folder is for design-system components only: pieces that are generic, reusable and own no game
logic. Feature components that orchestrate state or talk to a context stay in
[`client/src/components`](../components) and consume what lives here.

## Folder layout

One folder per component, named after it in PascalCase:

```
design-system/
  README.md
  tokens/           the design tokens, one file per category
  effects/          stylesheets shared by several components, such as the hover ring
  Button/
    Button.jsx          markup, props and interactivity
    Button.css          positioning and visuals
    Button.spec.js      tests
    Button.stories.jsx  Storybook stories, one per variant / state
    Button.figma.tsx    Code Connect mapping to the Figma component
    assets/             the images it imports, when it has any
```

A component's images go in its own `assets/` folder, all in the same format and all at the same
size — twice the size the component renders them at, so they stay sharp on a dense screen
(`ImageParticipant`'s are kept as exported, three times that size).

The logo assets are the exception: vectors, so one file covers every size. There are two, the mark
and the wordmark, and the lockup is composed from them rather than exported flat. The mark comes
out of Figma at around 46 KB, almost all of it a dot grid written as 441 separate circles, and goes
through [`config/svg/optimise-logo.py`](../../config/svg/optimise-logo.py) — which tiles that grid
as a `<pattern>` and runs SVGO with every geometry-rewriting plugin turned off. That leaves a tenth
of the export, 1.3 KB over the wire, with no pixel off by more than 11/255 at the sizes the mark is
drawn and none at all at whole-number scales. **Re-run it on a fresh export**: Figma writes the 441
circles again every time.

Grouped Figma families (`Icon/*`, `Logo/*`, `Card/*`…) keep the family as a prefix in the folder
name — `IconClose`, `CardMusicSelection` — so the file tree stays flat and greppable.

## Tokens

[`tokens/`](tokens) holds the design tokens, one file per category. Figma is the source of truth:
no value changes here without changing it there.

| File                                      | Holds                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| [`colors.css`](tokens/colors.css)         | the palette primitives, then brand, backgrounds, actions, text, borders, feedback  |
| [`typography.css`](tokens/typography.css) | families, weights and sizes, then one whole style per Figma text style             |
| [`spacing.css`](tokens/spacing.css)       | the 4/8 scale, then `padding-*`, `gap-*` and the screen-level steps                |
| [`radius.css`](tokens/radius.css)         | the raw radii, then `radius-sm` / `md` / `full`                                    |
| [`borders.css`](tokens/borders.css)       | the raw widths, then `border-width-default` / `-selected` / `-focus`               |
| [`shadows.css`](tokens/shadows.css)       | card halos and the button shadow                                                   |
| [`gradients.css`](tokens/gradients.css)   | the two brand gradients                                                            |
| [`sizes.css`](tokens/sizes.css)           | the one size scale — icons, avatars, logos, button heights — and the content width |
| [`index.css`](tokens/index.css)           | imports them all, in dependency order                                              |

Four rules hold the system together:

- **Two layers.** Primitives (`--primitive-*`, `--font-family-*`, `--font-weight-*`, `--font-size-*`,
  `--space-*`, `--radius-4/12/9999`, `--border-width-1/3`) are raw values and are never used in a
  component; a primitive never changes value, a new value means a new primitive. The semantic tokens
  below them (`--color-*`, `--padding-*`, `--gap-*`, `--radius-sm…`, `--border-width-default…`,
  `--font-<style>`, `--shadow-*`, `--gradient-*`) carry the decision and are what components use.
- **Colors are the only raw values.** Gradients and shadows are composed from them with `var()` and
  `color-mix()`, so changing a color reaches them. Keep it that way.
- **A whole text style at a time** — `font: var(--font-heading-md)` — never a size or a weight on
  its own.
- **`padding` inside, `gap` between.** There is no margin token: the parent owns the space.

A component has one version, the same on mobile and desktop; a bigger one is a size of its own
(`--size-64` / `--size-90`), not a breakpoint. The one change it makes with the window is to give way
in a low one, through the elastic tokens (see [Low windows](#low-windows)). Only the tokens suffixed `-mobile` /
`-desktop` depend on the screen, and the component picks between them in its own media query — the
token files hold no media query at all:

```css
.screen {
  max-width: var(--layout-max-width);
  padding: var(--padding-screen-y-mobile) var(--padding-screen-x-mobile);
  gap: var(--gap-xl);
}
.screen-title {
  font: var(--font-heading-xl-mobile);
}

@media (width >= 1024px) {
  .screen {
    padding: var(--padding-screen-y-desktop) var(--padding-screen-x-desktop);
  }
  .screen-title {
    font: var(--font-heading-xl-desktop);
  }
}
```

Three things are still open on the token source, to settle with the first coded screens: the desktop
breakpoint (1024px proposed, mockups are 393 / 1280), the unit (`px` as in Figma, or `rem`), and
whether very large screens get their own `-wide` tokens.

Every component here takes all of its values from these tokens, and no raw value goes in a component
file. A value the tokens don't carry yet is added to `tokens/` first.

[`LogoApp`](LogoApp) and [`LogoAppLockup`](LogoAppLockup) are the two components that bind no token
at all, and the exception is the point: the logo is a specific element rather than a systemic one.
Its gradient, hues and corner radius live inside its asset, so nothing recolors it, and its size is
the host's — `100%` on both axes with `object-fit: contain` — so the same mark serves a splash
screen and a top bar without a size of its own. A component that is _not_ a logo takes its size
from the size scale above.

[`Vinyle`](Vinyle) is the other exception, for part of itself: the scenery of the record (disc,
grooves, reflections, halo, outline of the label, sound beat circles) is written in raw colors, and
its dimensions are its own rather than steps of the size scale. What carries meaning — the label,
its core and its text — takes the tokens.

The lockup composes rather than duplicates: it renders `LogoApp` next to a wordmark asset, the way
the Figma component places an instance of `Logo/App` beside the `C-KOI` vector. Its numbers are
ratios, never lengths — the box carries the aspect ratio of the Figma frame, the two children take
a share of it, and the gap is what `space-between` leaves over. A fixed `gap` would be right at one
size and wrong at every other, and those proportions are part of the logo. Sizing the mark inside
that layout is what the `--logo-app-inline-size` / `--logo-app-block-size` custom properties on
`LogoApp` are for; nothing else sets them.

The app loads `tokens/index.css` from [`index.css`](../index.css), on `:root`, beside the legacy
[`styles/tokens.css`](../styles/tokens.css) that the screens not yet migrated still use. The design
system wins: a name both files would define lives here only, and the legacy one is deleted —
`--space-4/8`, `--radius-sm/md/full` and `--color-text-muted` went that way, and the legacy screens
that used them now take the design-system values. Never add to the legacy file a name defined here.

## Rules

Everything in [`CLAUDE.md`](../../../CLAUDE.md) applies; the points that matter most here:

- **HTML** carries the semantics. Native elements first (`<button>`, `<dialog>`, `<input>`, the
  Popover API) before any custom markup; a component is only accessible if its DOM says what it is.
- **CSS** owns positioning and visuals. Every value comes from the tokens in [`tokens/`](tokens)
  — no raw colors, spacings or radii in a component file. Responsive behaviour goes through media
  queries and container queries.
- **JS** handles interactivity and data. Visual changes it triggers are passed down as CSS custom
  properties rather than ad-hoc inline styles, and native browser APIs come before any library.
- A `<button>` laid out in **flex or grid always sets its `align-items`**, even to `stretch`.
  Chrome before 133 and Safari before March 2025 give a button a default
  `align-items: flex-start`, so a button that relies on the stretching loses its shape there.
- Variants and states from Figma map to **props → data attributes or classes**, not to separate
  components: `<Button variant="primary" size="large">`, styled via `[data-variant="primary"]`.
- Each component ships with a `.spec.js` covering its states and its accessible API.
- Each component ships with a `.figma.tsx` so Figma links the design node to the real code (see
  below).

## Low windows

A screen follows the height of the window as well as its width. When the window is too low for
everything to show, the screen gives way in this order, and only goes to the next step if the one
before is not enough:

1. **Vertical spaces first.** They shrink with the height of the window, down to **16px** between two
   blocks and **12px** inside a block, and grow back the same way up to the spaces of the mockups,
   with no jump. A screen takes the `*-elastic` tokens of [`spacing.css`](tokens/spacing.css) in
   place of the fixed ones: full from 832px high, at their floor from 680px down.
2. **Then the width.** If there is room, elements go side by side rather than under each other.
3. **Then the images.** They shrink down to the step below them on the size scale, also gradually:
   the `--elastic-size-*` tokens of [`sizes.css`](tokens/sizes.css), full from 680px high, at their
   floor from 520px down. The elastic size belongs to the component that owns the image
   (`CardMusicSelection`, `CardGameSelection`, `CardThemeSelection`, `AvatarGrid`), so every screen
   showing it gets it. A size an image must keep stays fixed, such as a QR code that phones scan.
4. **Then the content scrolls**, but never the actions.

**The actions at the bottom of the screen are always visible**, whatever the height of the window:
they stay at the bottom (`SetupStep` keeps its footer there), and only what is above them scrolls.

Screens that hold a list (themes, avatars, settings, ranking, players) are made to scroll: their
list does not have to fit in the window, and steps 1 to 3 do not try to make it fit. Their main
button still stays at the bottom.

Texts and buttons never shrink, so they stay readable and easy to press.

## Storybook

Components are showcased in [Storybook](https://storybook.js.org) (`.storybook/`), which loads every
`design-system/**/*.stories.jsx` and the app's global stylesheet (fonts, tokens, base styles).

```bash
yarn storybook        # dev server on http://localhost:6006
yarn build-storybook  # static build in storybook-static/
```

Docs pages are generated from the stories (`autodocs`) and the a11y addon audits each one.

## Figma Code Connect

`<Name>.figma.tsx` is the bridge between a Figma node and its implementation: once published, Figma
Dev Mode shows our actual JSX for that component instead of generated markup, and the MCP server
returns it too, which keeps generated code aligned with this folder.

```tsx
// Button/Button.figma.tsx
import figma from "@figma/code-connect";
import Button from "@design-system/Button/Button";

figma.connect(Button, "<url of the Figma node>", {
  props: {
    // map Figma variants and layers onto the component props
    label: figma.string("Label"),
  },
  example: (props) => <Button>{props.label}</Button>,
});
```

The file is `.tsx` because Code Connect only parses that extension; it is read by the Figma CLI and
never bundled into the app, so it brings no TypeScript into the build. Jest only matches `.js` /
`.jsx` and ESLint only lints `.js` / `.mjs` / `.cjs`, so neither picks these files up.
[`figma.config.json`](../../figma.config.json) tells the CLI where they are; publishing a mapping
also needs `@figma/code-connect`, which is not installed yet.

## Component tracking

Status: ⬜ to do · ✅ done

Only the variants and states carried by the markup are listed, so a component counts as done once
all of them are covered. Interaction states (hover, pressed, focus) are not tracked: they belong to
every interactive component and are handled in CSS through the matching pseudo-classes.

`NavigationFooter` and `OverlayScrim` are Laurent's to code.

`Game/Infos manche`, `Game/Game control`, `Image/QR code` and `List/Player item` are not needed in
the design system, so they are not tracked.

### Buttons

| Component             | Figma name                | Variants / states                  | Status |
| --------------------- | ------------------------- | ---------------------------------- | ------ |
| Button                | `Button`                  | 3 styles × 2 sizes (large, medium) | ✅     |
| ButtonIcon            | `Button/Icon`             | 2 styles (on dark, on light)       | ✅     |
| ButtonIconAdd         | `Button/Icon/Add`         | —                                  | ✅     |
| ButtonIconGameControl | `Button/Icon/GameControl` | —                                  | ✅     |
| ButtonRank            | `Button/Rank`             | crown on first place × shared      | ✅     |

### Icons

Figma has one component per icon; the code has one component for all of them, the icon being a
value rather than a component of its own — `<Icon name="chevron-left" />`, never `IconChevronLeft`.
`name` is the Figma name without its `Icon/` prefix, lowercased and hyphenated, and is also the name
of the asset in [`Icon/assets`](Icon/assets).

| Component | Figma name                                                                                                                                                                              | Variants / states                                | Status |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------ |
| Icon      | `Icon/Add`, `Icon/Check`, `Icon/Chevron left`, `Icon/Chevron right`, `Icon/Close`, `Icon/Pause`, `Icon/Play`, `Icon/Search`, `Icon/Settings`, `Icon/Share`, `Icon/Skip`, `Icon/Warning` | 12 icons × 2 sizes (`30`, `20` beside a caption) | ✅     |

### Forms

| Component     | Figma name        | Variants / states     | Status |
| ------------- | ----------------- | --------------------- | ------ |
| FormTextField | `Form/Text field` | —                     | ✅     |
| FormField     | `Form/Form field` | error × filled, empty | ✅     |
| FormSwitch    | `Form/Switch`     | selected true, false  | ✅     |

`FormField` fills its parent up to 340px, error bar included, like `Button`, and is at least 160px wide,
or as wide as a narrower parent. The limits belong to the component, so screens add no width rule of
their own; one with a real need for other limits sets `--form-field-min-width` or
`--form-field-max-width`.

### Cards

`Card/Text content` has no component of its own: only `Card/Game selection` uses it, which renders
its title and text itself. The logo area and the label of `Card/Music selection` are likewise part
of that component.

| Component                 | Figma name                      | Variants / states               | Status |
| ------------------------- | ------------------------------- | ------------------------------- | ------ |
| CardMusicSelection        | `Card/Music selection`          | selected                        | ✅     |
| CardGameSelection         | `Card/Game selection`           | selected                        | ✅     |
| CardThemeSelection        | `Card/Theme selection`          | vertical, horizontal × selected | ✅     |
| CardThemeSelectionSeeMore | `Card/Theme selection see more` | selected                        | ✅     |

The horizontal `CardThemeSelection` is between 240px and 340px wide, or as wide as a parent narrower
than 240px. As for `FormField`, the limits belong to the component.

### Navigation

| Component        | Figma name           | Variants / states        | Status |
| ---------------- | -------------------- | ------------------------ | ------ |
| NavigationTopBar | `Navigation/Top bar` | default, music connected | ✅     |
| NavigationFooter | `Navigation/Footer`  | light, dark              | ⬜     |

### Overlays

`OverlayPopover` brings its own appearance animation and its own veil (`scrim`), so a screen adds
neither: it sets the text, the button and, in CSS, what the bubble points at (`position-anchor`).

| Component      | Figma name        | Variants / states   | Status |
| -------------- | ----------------- | ------------------- | ------ |
| OverlayPopover | `Overlay/Popover` | left, middle, right | ✅     |
| OverlayScrim   | `Overlay/Scrim`   | —                   | ⬜     |

### Avatars and players

| Component        | Figma name          | Variants / states | Status |
| ---------------- | ------------------- | ----------------- | ------ |
| AvatarImage      | `Avatar/Image`      | 16 avatars        | ✅     |
| AvatarSelectable | `Avatar/Selectable` | selected          | ✅     |
| AvatarGrid       | `Avatar/Grid`       | —                 | ✅     |

### Game

| Component | Figma name | Variants / states                              | Status |
| --------- | ---------- | ---------------------------------------------- | ------ |
| Vinyle    | `Vinyle`   | guess, timer, timer-disabled, reveal, disabled | ✅     |

### Images

| Component        | Figma name          | Variants / states                                                                                                         | Status |
| ---------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------ |
| ImageParticipant | `Image/Participant` | 2 roles (player, host)                                                                                                    | ✅     |
| ImageTheme       | `Image/Theme`       | 12 themes (default, Disney, disco, 80/90s, TV series, film music, French variety, rap, electro, rock, summer hit, reggae) | ✅     |

### Logos

| Component         | Figma name            | Variants / states                                         | Status |
| ----------------- | --------------------- | --------------------------------------------------------- | ------ |
| LogoApp           | `Logo/App`            | — (no size: fills its host)                               | ✅     |
| LogoAppLockup     | `Logo/App lockup`     | 2 orientations (vertical, horizontal)                     | ✅     |
| LogoMusicProvider | `Logo/Music provider` | 4 providers (Spotify, Deezer, Apple Music, YouTube Music) | ✅     |

### Templates

Page-level layouts in Figma, not design-system components. They are assembled in
[`client/src/pages`](../pages) from the components above; listed here only to keep the mapping with
Figma complete.

The backdrop of the game-setup screens (default background and three brand halos) lives in
[`components/SetupScreen`](../components/SetupScreen), first used by the splash screen; the game
screens get a backdrop of their own.

| Template | Figma name          | Breakpoints     | Status |
| -------- | ------------------- | --------------- | ------ |
| Screen 1 | `Template/Screen 1` | mobile, desktop | ⬜     |
| Screen 2 | `Template/Screen 2` | mobile, desktop | ⬜     |
| Panel    | `Template/Panel`    | mobile, desktop | ⬜     |

## Adding a component

1. Open its node in Figma and read its variants and states.
2. Create `design-system/<Name>/` with `<Name>.jsx`, `<Name>.css`, `<Name>.spec.js`,
   `<Name>.stories.jsx` and `<Name>.figma.tsx`.
3. Map every variant to a prop, every token to a custom property from `tokens/`; add a new
   token there rather than hardcoding a value.
4. Point `<Name>.figma.tsx` at the node URL and map its variants to the props.
5. Check keyboard navigation, focus visibility and contrast.
6. Flip its row above to ✅ in the same commit.
