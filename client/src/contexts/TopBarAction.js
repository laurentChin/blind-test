import { createContext, useContext, useEffect, useRef } from "react";

// Lets a screen put its button in the top bar its layout draws.
const TopBarActionContext = createContext(() => {});

function useTopBarAction({ enabled, icon, label, onClick }) {
  const setAction = useContext(TopBarActionContext);
  // The latest handler, without re-registering the button on every render.
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  useEffect(() => {
    if (!enabled) return;

    setAction({ icon, label, onClick: () => onClickRef.current() });

    return () => setAction(undefined);
  }, [enabled, icon, label, setAction]);
}

// Lets the first steps of a game, which carry the big logo and no bar, ask for
// the bar once they have moved past the music source.
const TopBarShownContext = createContext(() => {});

function useTopBarShown(shown) {
  const setShown = useContext(TopBarShownContext);

  useEffect(() => {
    setShown(shown);

    return () => setShown(false);
  }, [shown, setShown]);
}

// Lets a screen hosting a game say how to cancel it, for its layout to do so
// when the host leaves by the logo of the top bar.
const CancellableGameContext = createContext(() => {});

// `dialog` is what the confirmation says, the host's cancellation by default.
function useCancellableGame({ enabled, needsConfirm, onCancel, dialog }) {
  const setGame = useContext(CancellableGameContext);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!enabled) return;

    setGame({ needsConfirm, dialog, cancel: () => onCancelRef.current() });

    return () => setGame(undefined);
  }, [enabled, needsConfirm, dialog, setGame]);
}

export {
  CancellableGameContext,
  useCancellableGame,
  TopBarActionContext,
  TopBarShownContext,
  useTopBarAction,
  useTopBarShown,
};
