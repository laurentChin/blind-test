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

// The game-setup screens: the setup backdrop stays behind them, the splash
// screen fades out over it and the screen fades in.
//
// The first step of a game, the music provider, carries the logo the splash
// screen lands on, so it has no top bar. The screens after it have
// `Navigation/Top bar`, which shows the music source the game plays from (read
// on every render: the first step changes it). The role step asks for it too,
// once a source is connected (`useTopBarShown`).
const SetupLayout = ({ splash }) => {
  const navigate = useNavigate();
  const isFirstSteps = useMatch("/") !== null;
  // A screen's own button takes the place of the connection status.
  const [action, setAction] = useState();
  const [isBarAsked, setIsBarAsked] = useState(false);
  // The game the screen hosts, if any: leaving by the top bar cancels it.
  const [game, setGame] = useState();
  // Where the host is headed while asked whether to cancel.
  const [askedExit, setAskedExit] = useState();

  const leaveGame = (state) => {
    setAskedExit(undefined);
    game?.cancel();
    navigate("/", { state });
  };

  const askToLeave = (state) =>
    game?.needsConfirm ? setAskedExit({ state }) : leaveGame(state);

  return (
    <SetupScreen splashPhase={splash.phase} fadeDuration={splash.fadeDuration}>
      <TopBarActionContext.Provider value={setAction}>
        <TopBarShownContext.Provider value={setIsBarAsked}>
          <CancellableGameContext.Provider value={setGame}>
            <AppShell
              header={
                isFirstSteps && !isBarAsked ? null : (
                  <NavigationTopBar
                    onLogoClick={() => askToLeave()}
                    action={action}
                    onMusicProviderClick={() =>
                      askToLeave({ changeProvider: true })
                    }
                    musicProvider={
                      action ? undefined : getSelectedProvider() || undefined
                    }
                  />
                )
              }
            />
          </CancellableGameContext.Provider>
        </TopBarShownContext.Provider>
      </TopBarActionContext.Provider>
      <CancelGameDialog
        open={!!askedExit && !!game}
        onConfirm={() => leaveGame(askedExit?.state)}
        onClose={() => setAskedExit(undefined)}
      />
    </SetupScreen>
  );
};

// Every other screen has a backdrop of its own: the splash screen plays on
// the setup backdrop alone, then hands over to the screen.
const OtherLayout = ({ splash }) =>
  splash.phase === "done" ? (
    <AppShell />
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
