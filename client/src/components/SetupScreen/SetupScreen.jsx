import PropTypes from "prop-types";

import Splashscreen from "@components/Splashscreen/Splashscreen";

import "@components/SetupScreen/SetupScreen.css";

const SPLASH_PHASES = ["showing", "leaving", "done"];

/**
 * The layout of every game-setup screen (Figma: `Template/Screen`, setup
 * variant). It owns the backdrop those screens share — the default background
 * and three blurred halos in the brand colors — which stays put while they
 * change. The game screens have one of their own and do not use this layout.
 *
 * It also hosts the splash screen of the first load, over that backdrop:
 * while `splashPhase` is "showing" the screen's content is invisible and
 * inert; on "leaving" the splash screen fades out, then the content fades in;
 * on "done" the splash screen is gone. `fadeDuration` (ms) times both fades,
 * handed to the stylesheet as a custom property.
 *
 * It is the root of the design-system scope: the tokens are declared on
 * `.design-system` (see design-system/tokens/index.css).
 */
const SetupScreen = ({ splashPhase = "done", fadeDuration = 0, children }) => (
  <div
    className="design-system setup-screen"
    data-splash={splashPhase}
    style={{ "--setup-screen-fade-duration": `${fadeDuration}ms` }}
  >
    <div className="setup-screen-backdrop" aria-hidden="true">
      <span className="setup-screen-halo" data-color="secondary" />
      <span className="setup-screen-halo" data-color="tertiary" />
      <span className="setup-screen-halo" data-color="primary" />
    </div>
    {splashPhase !== "done" && (
      <div
        className="setup-screen-splash"
        aria-hidden={splashPhase === "leaving" ? "true" : undefined}
      >
        <Splashscreen />
      </div>
    )}
    <div className="setup-screen-content" inert={splashPhase !== "done"}>
      {children}
    </div>
  </div>
);

SetupScreen.propTypes = {
  splashPhase: PropTypes.oneOf(SPLASH_PHASES),
  fadeDuration: PropTypes.number,
  children: PropTypes.node,
};

export default SetupScreen;
export { SPLASH_PHASES };
