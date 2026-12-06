// Searches the iTunes catalog, which needs no key and gives each song's
// release date: what a theme's tracks are made of, the artwork only helping
// to tell results apart. It is only a source of metadata; the audio is looked up later at the
// provider each player chose. Another catalog (Deezer, MusicBrainz) only has
// to return the same shape from a `search(term)`.
const SEARCH_URL = "https://itunes.apple.com/search";
// The most iTunes returns, and it ignores any offset: one call gets every
// result there will be, which the backstage then shows page by page.
const LIMIT = 200;
// A thumbnail, sharp at twice its size in the backstage.
const ARTWORK_SIZE = 120;

export async function search(term, { fetch = globalThis.fetch } = {}) {
  const url = new URL(SEARCH_URL);
  url.search = new URLSearchParams({
    term,
    media: "music",
    entity: "song",
    limit: String(LIMIT),
    country: "FR",
  });

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });

  if (!response.ok) {
    throw new Error(`iTunes search answered ${response.status}`);
  }

  const { results = [] } = await response.json();

  return dedupe(results.filter(isSong).map(toTrack));
}

const isSong = result =>
  result.kind === "song" && result.trackName && result.artistName;

function toTrack(result) {
  return {
    title: result.trackName,
    performers: splitPerformers(result.artistName),
    year: Number.parseInt(result.releaseDate, 10) || null,
    album: result.collectionName ?? null,
    artwork:
      result.artworkUrl100?.replace(
        /\/100x100bb\./,
        `/${ARTWORK_SIZE}x${ARTWORK_SIZE}bb.`
      ) ?? null,
  };
}

// iTunes joins the performers of a song into one name: "Daft Punk, Pharrell
// Williams & Nile Rodgers". A lone "&" is often part of a band's name (Simon
// & Garfunkel), so it only separates performers after a comma. Some names
// still get split (Earth, Wind & Fire): the backstage lets them be fixed
// before the track is added.
export function splitPerformers(artistName) {
  if (!artistName.includes(", ")) {
    return [artistName.trim()];
  }

  return artistName
    .split(/, | & /)
    .map(name => name.trim())
    .filter(Boolean);
}

// The same song comes out of several albums (single, album, compilation).
function dedupe(tracks) {
  const seen = new Set();

  return tracks.filter(track => {
    const key = [track.title, ...track.performers, track.year]
      .join("\u0000")
      .toLowerCase();

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}
