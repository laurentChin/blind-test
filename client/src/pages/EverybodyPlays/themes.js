// What the playlist generator is given: a theme managed in the backstage, or
// the one the player typed. `terms` is what the provider is searched with.
function buildCustomTheme(text = "") {
  const trimmed = text.trim();

  return trimmed ? { id: "custom", text: trimmed, terms: trimmed } : null;
}

// `theme` as the public API details it, tracks included.
function buildManagedTheme({ id, name, locked, tracks }) {
  return { id, managed: true, locked, tracks, terms: name };
}

export { buildCustomTheme, buildManagedTheme };
