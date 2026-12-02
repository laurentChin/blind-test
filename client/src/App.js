import React, { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import { CreateSession } from "@pages/CreateSession/CreateSession";
import { Master } from "@pages/Master/Master";
import { EverybodyPlaysHost } from "@pages/EverybodyPlays/EverybodyPlaysHost";

import "@/App.css";
import { Session } from "@pages/Session/Session";
import { Board } from "@pages/Board/Board";
import { Privacy } from "@pages/Privacy/Privacy";
import { ToastProvider } from "@components/Toast/Toast";

// Loaded on demand: players never need the backstage or its auth client.
const Backstage = lazy(() => import("@pages/Backstage/Backstage"));

function App() {
  return (
    <ToastProvider>
      <div className="App">
        <header className="App-header">
          <a className="App-brand" href="/">
            Blind test
          </a>
        </header>
        <main>
          <Router>
            <Routes>
              <Route path="/" exact element={<CreateSession />} />
              <Route
                path="/create-session/classic"
                exact
                element={<Master />}
              />
              <Route
                path="/create-session/everybody-plays"
                exact
                element={<EverybodyPlaysHost />}
              />
              <Route path="/session/:uuid" exact element={<Session />} />
              <Route path="/board/:uuid" exact element={<Board />} />
              <Route path="/privacy" exact element={<Privacy />} />
              <Route
                path="/backstage"
                exact
                element={
                  <Suspense fallback={<p role="status">Loading…</p>}>
                    <Backstage />
                  </Suspense>
                }
              />
            </Routes>
          </Router>
        </main>
        <footer className="App-footer">
          <a href="/privacy">Privacy</a>
        </footer>
      </div>
    </ToastProvider>
  );
}

export default App;
