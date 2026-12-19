import createRecordedSound from "@helpers/recordedSound";
import booingUrl from "@helpers/sounds/huees-rien.mp3";

// The crowd that boos a player who found nothing, 2.1 s. Cut from "Group Boo 3"
// by CHallSmith on freesound.org, under the Creative Commons 0 licence. The
// file is at about -33 LUFS, its peaks at -19 dBFS: raised to the -20 of the
// other sounds of the game, its peaks then at -6.
const LEVEL = 4.6;

const booing = createRecordedSound(booingUrl, LEVEL);

/** Fetches and decodes the booing once, so that it starts at once. */
const loadBooing = booing.load;

/**
 * Plays the booing through the shared audio context. Not loaded yet, it is
 * skipped, and loaded for the next time.
 */
const playBooing = booing.play;

/** Fades out the booing if it is still playing. */
const stopBooing = booing.stop;

/** The milliseconds of booing still to be heard: 0 if there is none. */
const booingLeft = booing.left;

export { booingLeft, loadBooing, playBooing, stopBooing };
