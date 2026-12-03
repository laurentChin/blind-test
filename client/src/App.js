import React, { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Link,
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
import SetupScreen from "@components/SetupScreen/SetupScreen";
import { useSplashscreen } from "@/hooks/useSplashscreen";

// Loaded on demand: players never need the backstage or its auth client.
const Backstage = lazy(() => import("@pages/Backstage/Backstage"));

// Links go through the router, not full page loads: the splash screen
// belongs to loading the site, not to moving around it.
const AppShell = () => (
  <div className="App">
    <header className="App-header">
      <Link className="App-brand" to="/">
        C-KOI
      </Link>
    </header>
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
const SetupLayout = ({ splash }) => (
  <SetupScreen splashPhase={splash.phase} fadeDuration={splash.fadeDuration}>
    <AppShell />
  </SetupScreen>
);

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

SetupLayout.propTypes = { splash: splashPropType };
OtherLayout.propTypes = { splash: splashPropType };

function App() {
  // Held here rather than in the layouts, so moving between the two kinds of
  // screen never plays it again.
  const splash = useSplashscreen();

  return (
    <ToastProvider>
      <Router>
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
              path="/backstage"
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
