// In development, says once per record in the console when something around
// it stops the sound beat circles from blending into the screen. Each of these
// puts them on a layer of their own, where they turn into flat white rings.

const warned = new WeakSet();

// A value the engine leaves empty is the default one.
const set = (value, initial) => Boolean(value) && value !== initial;

const isMoved = (style) =>
  ["transform", "scale", "rotate", "translate"].some((property) =>
    set(style[property], "none"),
  );

const checkSoundBeat = (beats) => {
  if (!beats?.isConnected || warned.has(beats)) return;

  const problems = [];
  const circles = [...beats.children];
  if (
    circles.some(
      (circle) =>
        circle.getAnimations?.().length ||
        set(getComputedStyle(circle).mixBlendMode, "overlay"),
    )
  ) {
    problems.push("des cercles animés ou qui ne sont plus en overlay");
  }

  let element = beats;
  for (; element; element = element.parentElement) {
    const style = getComputedStyle(element);
    if (style.isolation === "isolate") break;
    if (
      isMoved(style) ||
      Number(style.opacity || 1) < 1 ||
      set(style.filter, "none") ||
      set(style.willChange, "auto") ||
      element.getAnimations?.().length
    ) {
      problems.push(element.className || element.tagName.toLowerCase());
    }
  }

  if (!element) {
    problems.push("un écran sans isolation: isolate");
  } else if (isMoved(getComputedStyle(element))) {
    problems.push("un écran transformé");
  }

  if (problems.length) {
    warned.add(beats);
    console.warn(
      `[C-KOI] Sound beat : soft-light menacé par ${problems.join(", ")}`,
    );
  }
};

export default checkSoundBeat;
