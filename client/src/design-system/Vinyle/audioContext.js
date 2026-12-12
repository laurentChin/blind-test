// The one audio context every record shares: browsers cap how many a page may
// open, and an `<audio>` element routed into one can never leave it.
//
// Create it only from something the player did — a buzz, a track they
// started — or the browser keeps it suspended.

let context = null;

const getAudioContext = () => {
  if (!context) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === "suspended") context.resume();

  return context;
};

export default getAudioContext;
