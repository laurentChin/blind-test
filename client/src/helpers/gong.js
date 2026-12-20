import createRecordedSound from "@helpers/recordedSound";
import gongUrl from "@helpers/sounds/gong-fin-de-timer.mp3";

// The gong that ends the answer timer, 3.2 s: two strikes 1 s apart, the
// second when the record of the player who buzzed lands on the cover. The file
// is at about -16 LUFS: lowered to the -20 of the other sounds of the game.
const LEVEL = 0.63;

const gong = createRecordedSound(gongUrl, LEVEL);

/**
 * Fetches and decodes the gong once, so that it starts exactly at 0. Call it
 * well before the first timer ends, from something the player did if possible.
 */
const loadGong = gong.load;

/** Fades out the gong if it is still ringing. */
const stopGong = gong.stop;

/**
 * Plays the gong through the shared audio context. Not loaded yet, it is
 * skipped rather than late, and loaded for the next time.
 */
const playGong = gong.play;

export { loadGong, playGong, stopGong };
