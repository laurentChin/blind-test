import { setSelectedProvider } from "@contexts/MusicProvider";

// Spotify's sign-in only ever comes back to the app's root (see Spotify.js).
// A screen elsewhere remembers its path before connecting, and gets it back
// before the router reads the address.
const STORAGE_KEY = "authReturnPath";

function rememberAuthReturn(path) {
  sessionStorage.setItem(STORAGE_KEY, path);
}

function forgetAuthReturn() {
  sessionStorage.removeItem(STORAGE_KEY);
}

// Run once per page load: whatever was remembered only ever applies to the
// load that follows it, so an abandoned sign-in doesn't redirect a later one.
function restoreAuthReturn() {
  const path = sessionStorage.getItem(STORAGE_KEY);
  forgetAuthReturn();

  const params = new URLSearchParams(window.location.search);

  if (!path || window.location.pathname !== "/") return;

  if (params.has("code")) {
    window.history.replaceState({}, "", `${path}${window.location.search}`);
  } else if (params.has("error")) {
    // Refused: let go of the provider, or the screen would ask again at once.
    setSelectedProvider("");
    window.history.replaceState({}, "", path);
  }
}

export { rememberAuthReturn, forgetAuthReturn, restoreAuthReturn };
