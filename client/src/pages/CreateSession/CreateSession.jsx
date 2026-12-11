import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import LogoAppLockup from "@design-system/LogoAppLockup/LogoAppLockup";
import { ProviderSelect } from "@components/ProviderSelect/ProviderSelect";
import { ProviderHint } from "@pages/CreateSession/ProviderHint";
import { RoleSelect } from "@pages/CreateSession/RoleSelect";
import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";
import { useProviderAuth } from "@/hooks/useProviderAuth";
import { useTopBarShown } from "@contexts/TopBarAction";
import { runViewTransition } from "@helpers/viewTransition";

import "@pages/CreateSession/CreateSession.css";

/**
 * The first screens of a new game: the music source, then the role, which
 * picks the game mode and opens its configuration (`/create-session/<mode>`):
 * the game only starts once that is validated. Each is a step of this page
 * rather than a route, so the logo stays where it is between them — the
 * splash screen lands it here.
 *
 * The role step shows once a source is connected, a sign-in that left the
 * site for Spotify's included. The music source of the top bar changes it
 * (`changeProvider` in the location state), the first time with a bubble
 * pointing at it. It has the top bar, with the logo, in place of
 * the big one of the source step. A source still connected from earlier goes
 * straight to it.
 */
const PROVIDER_HINT_SEEN_KEY = "providerHintSeen";

const CreateSession = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [provider, setProvider] = useState(getSelectedProvider());
  // Asked for by the music source of the top bar, from any screen.
  const [changingProvider, setChangingProvider] = useState(
    !!location.state?.changeProvider,
  );
  const [isHintSeen, setIsHintSeen] = useState(
    () => !!sessionStorage.getItem(PROVIDER_HINT_SEEN_KEY),
  );
  const musicProvider = useMusicProvider();
  const isAuthenticated = useProviderAuth(provider, musicProvider);

  useEffect(() => {
    if (!location.state?.changeProvider) return;

    setChangingProvider(true);
    // Consumed: a reload of the page does not ask again.
    navigate(".", { replace: true, state: null });
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const dismissHint = () => {
    sessionStorage.setItem(PROVIDER_HINT_SEEN_KEY, "true");
    setIsHintSeen(true);
  };

  const changeProvider = (newProvider) => {
    if (newProvider !== provider) {
      // Whatever playlist was picked belonged to the previous provider's
      // library — nothing downstream reuses it once the provider changes.
      sessionStorage.removeItem("playlistId");
    }

    setProvider(newProvider);
    setChangingProvider(false);
  };

  // Both screens have the top bar, which stays put while the page swaps (see
  // CreateSession.css).
  const openConfiguration = (mode) =>
    runViewTransition("top-bar", () => navigate(`/create-session/${mode}`));

  const isRoleStep = isAuthenticated && !changingProvider;

  // The source is chosen: the top bar holds the logo from here on.
  useTopBarShown(isRoleStep);

  return (
    <div className="CreateSession screen-centered">
      {/* Where the splash screen's logo lands (see SetupScreen.css). The role
          step has the top bar's logo instead. */}
      {!isRoleStep && (
        <div className="create-session-logo" data-splash-logo-target>
          <LogoAppLockup />
        </div>
      )}

      {isRoleStep ? (
        <section className="create-session-step" aria-labelledby="role-step">
          <h1 id="role-step" className="create-session-heading">
            Quel sera ton rôle&nbsp;?
          </h1>
          <RoleSelect onSelect={openConfiguration} />
          {!isHintSeen && <ProviderHint onDismiss={dismissHint} />}
        </section>
      ) : (
        <section
          className="create-session-step"
          aria-labelledby="provider-step"
          aria-describedby="provider-step-hint"
        >
          <hgroup className="create-session-titles">
            <h1 id="provider-step" className="create-session-heading">
              Connecte une source musicale
            </h1>
            <p id="provider-step-hint" className="create-session-hint">
              Avant de commencer, choisis via quelle source tes playlists seront
              lues
            </p>
          </hgroup>
          <ProviderSelect
            provider={provider}
            setProvider={changeProvider}
            isAuthenticated={isAuthenticated}
            onConnected={() => setChangingProvider(false)}
          />
        </section>
      )}
    </div>
  );
};

export { CreateSession };
