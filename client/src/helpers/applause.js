import createRecordedSound from "@helpers/recordedSound";
import applauseUrl from "@helpers/sounds/applaudissements-bar.mp3";

// A small group in a bar that applauds and cheers a player who scored, with a
// few whistles, 2.8 s. Cut from "Small Audience Cheer" by Robo9418 on
// freesound.org, under the Creative Commons 0 licence. The file is at the
// level of the booing, about -33 LUFS, its peaks at -15 dBFS: raised like the
// booing to the -20 of the other sounds of the game, its peaks then at -2.
const LEVEL = 4.6;

const applause = createRecordedSound(applauseUrl, LEVEL);

/** Fetches and decodes the applause once, so that it starts at once. */
const loadApplause = applause.load;

/**
 * Plays the applause through the shared audio context. Not loaded yet, it is
 * skipped rather than late, and loaded for the next time.
 */
const playApplause = applause.play;

export { loadApplause };
export default playApplause;
