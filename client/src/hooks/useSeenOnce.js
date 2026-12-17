import { useState } from "react";

/**
 * Whether something shown only once, such as a hint, was already seen on this
 * browser, and the way to say it was. The players have no account, so it is
 * kept in `localStorage`, under its own key: it outlives the game and the tab.
 */
function useSeenOnce(key) {
  const [isSeen, setIsSeen] = useState(() => !!localStorage.getItem(key));

  const markAsSeen = () => {
    localStorage.setItem(key, "true");
    setIsSeen(true);
  };

  return [isSeen, markAsSeen];
}

export { useSeenOnce };
