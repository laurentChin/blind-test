import PropTypes from "prop-types";

import ButtonIcon from "@design-system/ButtonIcon/ButtonIcon";
import LogoAppLockup from "@design-system/LogoAppLockup/LogoAppLockup";
import LogoMusicProvider, {
  MUSIC_PROVIDER_IDS,
  MUSIC_PROVIDER_NAMES,
} from "@design-system/LogoMusicProvider/LogoMusicProvider";

import "@design-system/effects/motion.css";
import "@design-system/NavigationTopBar/NavigationTopBar.css";

// The icons the Figma component swaps between in its right-hand slot.
const TOP_BAR_ACTION_ICONS = ["settings", "close"];

/**
 * The bar at the top of the screens (Figma: `Navigation/Top bar`): the app
 * logo on the left and, on the right, an optional icon button.
 *
 * With `onLogoClick` the logo is a link to the start of the game creation. A
 * plain click is handed to the handler, which decides whether to leave; a
 * modified one opens the link elsewhere and leaves the screen as it is.
 *
 * Passing `musicProvider` is the `Music connected` state of the Figma
 * component: the connection status takes the place of the button, so an
 * `action` passed along with it is not rendered. There is no `state` prop,
 * which could contradict the two others.
 *
 * With `onMusicProviderClick` the status is a button, the way to change the
 * music source from any screen that shows it.
 *
 * The action is a `ButtonIcon`, which brings its hover, pressed and focus
 * states: it only shows an icon, so `action.label` is its accessible name and
 * is required.
 */
const NavigationTopBar = ({
  action,
  musicProvider,
  onMusicProviderClick,
  onLogoClick,
}) => {
  const followLogo = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;

    event.preventDefault();
    onLogoClick();
  };

  const status = (
    <>
      {/* Named by the provider alone, to be read as "Spotify Connecté". */}
      <LogoMusicProvider
        provider={musicProvider}
        size="30"
        alt={MUSIC_PROVIDER_NAMES[musicProvider]}
      />
      <span>Connecté</span>
    </>
  );

  return (
    <header
      className="navigation-top-bar"
      data-state={musicProvider ? "musicConnected" : "default"}
      data-pinned={action ? "" : undefined}
    >
      {/* The lockup takes the width of its host, which this element sets. */}
      {onLogoClick ? (
        <a
          className="navigation-top-bar-logo"
          href="/"
          aria-label="C-KOI, revenir au début de la création"
          onClick={followLogo}
        >
          <LogoAppLockup orientation="horizontal" alt="" />
        </a>
      ) : (
        <div className="navigation-top-bar-logo">
          <LogoAppLockup orientation="horizontal" />
        </div>
      )}
      {musicProvider ? (
        onMusicProviderClick ? (
          <button
            type="button"
            className="navigation-top-bar-status"
            onClick={onMusicProviderClick}
          >
            {status}
          </button>
        ) : (
          <p className="navigation-top-bar-status">{status}</p>
        )
      ) : (
        action && (
          <ButtonIcon
            icon={action.icon}
            swapIcons={TOP_BAR_ACTION_ICONS}
            label={action.label}
            onClick={action.onClick}
          />
        )
      )}
    </header>
  );
};

NavigationTopBar.propTypes = {
  action: PropTypes.shape({
    icon: PropTypes.oneOf(TOP_BAR_ACTION_ICONS).isRequired,
    label: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired,
  }),
  musicProvider: PropTypes.oneOf(MUSIC_PROVIDER_IDS),
  onMusicProviderClick: PropTypes.func,
  onLogoClick: PropTypes.func,
};

export default NavigationTopBar;
export { TOP_BAR_ACTION_ICONS };
