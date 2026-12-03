import LogoAppLockup from "@design-systems/LogoAppLockup/LogoAppLockup";

import "@components/Splashscreen/Splashscreen.css";

/**
 * The logo and the tagline shown while the site loads. It has no backdrop of
 * its own: `SetupScreen` lays it over the one of the game-setup screens, and
 * fades it out.
 *
 * The lockup is the heading, named "C-KOI" by its own `alt`.
 */
const Splashscreen = () => (
  <div className="splashscreen">
    <h1 className="splashscreen-logo">
      <LogoAppLockup />
    </h1>
    <p className="splashscreen-tagline">
      Le blind test qui illumine
      <br />
      tes soirées
    </p>
  </div>
);

export default Splashscreen;
