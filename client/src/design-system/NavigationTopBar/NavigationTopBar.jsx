import PropTypes from "prop-types";

import ButtonIcon from "@design-systems/ButtonIcon/ButtonIcon";
import LogoAppLockup from "@design-systems/LogoAppLockup/LogoAppLockup";
import LogoMusicProvider, {
  MUSIC_PROVIDER_IDS,
  MUSIC_PROVIDER_NAMES,
} from "@design-systems/LogoMusicProvider/LogoMusicProvider";

import "@design-systems/NavigationTopBar/NavigationTopBar.css";

// The icons the Figma component swaps between in its right-hand slot.
const TOP_BAR_ACTION_ICONS = ["settings", "close"];

/**
 * The bar at the top of the screens (Figma: `Navigation/Top bar`): the app
 * logo on the left and, on the right, an optional icon button.
 *
 * Passing `musicProvider` is the `Music connected` state of the Figma
 * component: the connection status takes the place of the button, so an
 * `action` passed along with it is not rendered. There is no `state` prop,
 * which could contradict the two others.
 *
 * The action is a `ButtonIcon`, which brings its hover, pressed and focus
 * states: it only shows an icon, so `action.label` is its accessible name and
 * is required.
 */
const NavigationTopBar = ({ action, musicProvider }) => (
  <header
    className="navigation-top-bar"
    data-state={musicProvider ? "music-connected" : "default"}
  >
    {/* The lockup takes the width of its host, which this element sets. */}
    <div className="navigation-top-bar-logo">
      <LogoAppLockup orientation="horizontal" />
    </div>
    {musicProvider ? (
      <p className="navigation-top-bar-status">
        {/* Named by the provider alone, to be read as "Spotify Connecté". */}
        <LogoMusicProvider
          provider={musicProvider}
          size="2xs"
          alt={MUSIC_PROVIDER_NAMES[musicProvider]}
        />
        <span>Connecté</span>
      </p>
    ) : (
      action && (
        <ButtonIcon
          icon={action.icon}
          label={action.label}
          onClick={action.onClick}
        />
      )
    )}
  </header>
);

NavigationTopBar.propTypes = {
  action: PropTypes.shape({
    icon: PropTypes.oneOf(TOP_BAR_ACTION_ICONS).isRequired,
    label: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired,
  }),
  musicProvider: PropTypes.oneOf(MUSIC_PROVIDER_IDS),
};

export default NavigationTopBar;
export { TOP_BAR_ACTION_ICONS };
