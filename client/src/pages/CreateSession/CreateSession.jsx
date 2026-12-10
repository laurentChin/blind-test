import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@design-system/Button/Button";
import LogoAppLockup from "@design-system/LogoAppLockup/LogoAppLockup";
import { ProviderSelect } from "@components/ProviderSelect/ProviderSelect";
import { RoleSelect } from "@pages/CreateSession/RoleSelect";
import { getSelectedProvider, useMusicProvider } from "@contexts/MusicProvider";
import { useProviderAuth } from "@/hooks/useProviderAuth";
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
 * site for Spotify's included. A source still connected from earlier goes
 * straight to it; "Changer de source" comes back.
 */
const CreateSession = () => {
  const navigate = useNavigate();
  const [provider, setProvider] = useState(getSelectedProvider());
  const [changingProvider, setChangingProvider] = useState(false);
  const musicProvider = useMusicProvider();
  const isAuthenticated = useProviderAuth(provider, musicProvider);

  const changeProvider = (newProvider) => {
    if (newProvider !== provider) {
      // Whatever playlist was picked belonged to the previous provider's
      // library — nothing downstream reuses it once the provider changes.
      sessionStorage.removeItem("playlistId");
    }

    setProvider(newProvider);
    setChangingProvider(false);
  };

  // The configuration screen has the top bar: the logo's mark flies into it
  // (see CreateSession.css).
  const openConfiguration = (mode) =>
    runViewTransition("top-bar", () => navigate(`/create-session/${mode}`));

  const isRoleStep = isAuthenticated && !changingProvider;

  return (
    <div className="CreateSession screen-centered">
      {/* Where the splash screen's logo lands (see SetupScreen.css). */}
      <div className="create-session-logo" data-splash-logo-target>
        <LogoAppLockup />
      </div>

      {isRoleStep ? (
        <section className="create-session-step" aria-labelledby="role-step">
          <h1 id="role-step" className="create-session-heading">
            Quel sera ton rôle&nbsp;?
          </h1>
          <RoleSelect onSelect={openConfiguration} />
          <div className="create-session-actions">
            <Button
              variant="secondary"
              size="medium"
              onClick={() => setChangingProvider(true)}
            >
              Changer de source
            </Button>
          </div>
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
