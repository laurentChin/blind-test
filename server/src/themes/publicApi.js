import * as logger from "../logger.js";
import { getTheme, listPublicThemes } from "./themes.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const THEME_PATH = new RegExp(`^/themes/(${UUID})$`, "i");

export const isThemesPath = pathname =>
  pathname === "/themes" || pathname.startsWith("/themes/");

// What the game reads of the themes: no session, GET only. Writing them stays
// with the backstage API.
export function createThemesApi({ pool }) {
  return async pathname => {
    try {
      if (pathname === "/themes") {
        return { status: 200, body: await listPublicThemes(pool) };
      }

      const id = pathname.match(THEME_PATH)?.[1];
      const theme = id && (await getTheme(pool, id));

      if (theme) {
        const { name, illustration, locked, highlighted, tracks } = theme;

        return {
          status: 200,
          body: { id, name, illustration, locked, highlighted, tracks },
        };
      }

      return { status: 404, body: { error: "Not found" } };
    } catch (err) {
      logger.error(`request to ${pathname} failed: ${err.message}`);
      return { status: 500, body: { error: "Something went wrong" } };
    }
  };
}
