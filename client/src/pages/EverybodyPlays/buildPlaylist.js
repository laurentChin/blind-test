import { getTheme } from "@helpers/themesCatalog";
import {
  buildCustomTheme,
  buildManagedTheme,
} from "@pages/EverybodyPlays/themes";
import { generateThemePlaylist } from "@pages/EverybodyPlays/playlistGenerator";

// The tracks of a game, for the theme chosen: `themeId` for a managed one,
// `customTheme` for the player's own words. Rejects with a message to show.
async function buildPlaylist(musicProvider, { themeId, customTheme }, count) {
  let tracks;
  let name;
  let illustration;

  try {
    // The tracks of a theme are only fetched once it is played.
    const managed = themeId ? await getTheme(themeId) : null;
    const theme = managed
      ? buildManagedTheme(managed)
      : buildCustomTheme(customTheme);

    name = managed ? managed.name : theme.text;
    illustration = managed?.illustration;
    tracks = await generateThemePlaylist(musicProvider, theme, count);
  } catch (error) {
    console.error(error);
    // Spotify's Development Mode quota (see contexts/Spotify.js) — the only
    // failure worth a dedicated message: retrying right away can't work.
    throw new Error(
      error.reason === "QUOTA_EXCEEDED"
        ? "Le quota de ta source musicale est épuisé : réessaie dans un moment."
        : "La playlist n'a pas pu être générée : réessaie.",
    );
  }

  if (tracks.length < count) {
    throw new Error(
      "Pas assez de titres trouvés pour ce thème : essaies-en un autre.",
    );
  }

  return { tracks, theme: { themeId, customTheme, name, illustration } };
}

export { buildPlaylist };
