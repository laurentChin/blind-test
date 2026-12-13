import React, { lazy, Suspense, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Link,
  useMatch,
  useNavigate,
} from "react-router-dom";
import PropTypes from "prop-types";

import { CreateSession } from "@pages/CreateSession/CreateSession";
import { Master } from "@pages/Master/Master";
import { EverybodyPlaysHost } from "@pages/EverybodyPlays/EverybodyPlaysHost";

import "@/App.css";
import { Session } from "@pages/Session/Session";
import { Board } from "@pages/Board/Board";
import { Privacy } from "@pages/Privacy/Privacy";
import { ToastProvider } from "@components/Toast/Toast";
import NavigationTopBar from "@design-system/NavigationTopBar/NavigationTopBar";
import { getSelectedProvider } from "@contexts/MusicProvider";
import {
  CancellableGameContext,
  TopBarActionContext,
  TopBarShownContext,
} from "@contexts/TopBarAction";
import SetupScreen from "@components/SetupScreen/SetupScreen";
import CancelGameDialog from "@components/CancelGameDialog/CancelGameDialog";
import { useSplashscreen } from "@/hooks/useSplashscreen";

// Loaded on demand: players never need the backstage or its auth client.
const Backstage = lazy(() => import("@pages/Backstage/Backstage"));

// Links go through the router, not full page loads: the splash screen
// belongs to loading the site, not to moving around it.
//
// `header` replaces the default bar; `null` leaves the screen without one.
const AppShell = ({ header }) => (
  <div className="App">
    {header === undefined ? <NavigationTopBar /> : header}
    <main>
      <Outlet />
    </main>
    <footer className="App-footer">
      <Link to="/privacy">Privacy</Link>
    </footer>
  </div>
);

// The shell of a screen and the top bar its screens talk to: their button, and
// the game under way, which leaving by the bar cancels after a confirmation.
//
// `isSetup` screens show the music source the game plays from (read on every
// render: the first step changes it); `isBarHidden` leaves the bar out.
const GameShell = ({ isSetup = false, isBarHidden = false }) => {
  const navigate = useNavigate();
  // A screen's own button takes the place of the connection status.
  const [action, setAction] = useState();
  const [isBarAsked, setIsBarAsked] = useState(false);
  const [game, setGame] = useState();
  // Where the player is headed while asked whether to leave the game.
  const [askedExit, setAskedExit] = useState();

  const leaveGame = (state) => {
    setAskedExit(undefined);
    game?.cancel();
    navigate("/", { state });
  };

  const askToLeave = (state) =>
    game?.needsConfirm ? setAskedExit({ state }) : leaveGame(state);

  return (
    <>
      <TopBarActionContext.Provider value={setAction}>
        <TopBarShownContext.Provider value={setIsBarAsked}>
          <CancellableGameContext.Provider value={setGame}>
            <AppShell
              header={
                isBarHidden && !isBarAsked ? null : (
                  <NavigationTopBar
                    onLogoClick={
                      isSetup || game ? () => askToLeave() : undefined
                    }
                    action={action}
                    onMusicProviderClick={() =>
                      askToLeave({ changeProvider: true })
                    }
                    musicProvider={
                      !isSetup || action
                        ? undefined
                        : getSelectedProvider() || undefined
                    }
                  />
                )
              }
            />
          </CancellableGameContext.Provider>
        </TopBarShownContext.Provider>
      </TopBarActionContext.Provider>
      <CancelGameDialog
        {...game?.dialog}
        open={!!askedExit && !!game}
        onConfirm={() => leaveGame(askedExit?.state)}
        onClose={() => setAskedExit(undefined)}
      />
    </>
  );
};

// The game-setup screens: the setup backdrop stays behind them, the splash
// screen fades out over it and the screen fades in.
//
// The first step of a game, the music provider, carries the logo the splash
// screen lands on, so it has no top bar. The screens after it have
// `Navigation/Top bar`. The role step asks for it too, once a source is
// connected (`useTopBarShown`).
const SetupLayout = ({ splash }) => {
  const isFirstSteps = useMatch("/") !== null;

  return (
    <SetupScreen splashPhase={splash.phase} fadeDuration={splash.fadeDuration}>
      <GameShell isSetup isBarHidden={isFirstSteps} />
    </SetupScreen>
  );
};

// Every other screen has a backdrop of its own: the splash screen plays on
// the setup backdrop alone, then hands over to the screen.
const OtherLayout = ({ splash }) =>
  splash.phase === "done" ? (
    <GameShell />
  ) : (
    <SetupScreen
      splashPhase={splash.phase}
      fadeDuration={splash.fadeDuration}
    />
  );

const splashPropType = PropTypes.shape({
  phase: PropTypes.string.isRequired,
  fadeDuration: PropTypes.number.isRequired,
}).isRequired;

AppShell.propTypes = { header: PropTypes.node };
GameShell.propTypes = { isSetup: PropTypes.bool, isBarHidden: PropTypes.bool };
SetupLayout.propTypes = { splash: splashPropType };
OtherLayout.propTypes = { splash: splashPropType };

function App() {
  // Held here rather than in the layouts, so moving between the two kinds of
  // screen never plays it again.
  const splash = useSplashscreen();

  return (
    <ToastProvider>
      {/* Navigations commit synchronously rather than in a React transition,
          so one run in a view transition is on screen by the time the
          browser takes its new snapshot (see helpers/viewTransition). */}
      <Router useTransitions={false}>
        <Routes>
          <Route element={<SetupLayout splash={splash} />}>
            <Route path="/" element={<CreateSession />} />
            <Route path="/create-session/classic" element={<Master />} />
            <Route
              path="/create-session/everybody-plays"
              element={<EverybodyPlaysHost />}
            />
          </Route>
          <Route element={<OtherLayout splash={splash} />}>
            <Route path="/session/:uuid" element={<Session />} />
            <Route path="/board/:uuid" element={<Board />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route
              path="/backstage/*"
              element={
                <Suspense fallback={<p role="status">Loading…</p>}>
                  <Backstage />
                </Suspense>
              }
            />
          </Route>
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
