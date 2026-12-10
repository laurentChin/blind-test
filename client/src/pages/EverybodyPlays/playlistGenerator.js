// Builds an everybody-plays track list from a theme (see themes.js).
//
// A theme managed in the backstage lists its tracks: each is looked up with
// the provider's search by title and performer. Unless the theme is locked,
// what is missing then comes from searching its name, as for the player's own
// theme: the provider's editorial playlists when it exposes them (Apple
// Music, hand-curated), then its search. Those candidates are stripped of
// covers/karaoke and deduped by title so only the best-ranked version of a
// song survives — neither provider exposes a popularity score anymore, so its
// own search ranking is the best proxy for "the original recording".

const MAX_PAGES_PER_QUERY = 20;
const PAGES_PER_ROUND = 4;
// Collecting a bigger pool than needed keeps the weighted draw below from
// always landing on the very same tracks for a given theme.
const CANDIDATE_POOL_FACTOR = 2;
const MAX_TRACKS_PER_ARTIST = 2;
const EDITORIAL_WEIGHT = 1;
const SEARCH_WEIGHT = 0.6;
// How many of a theme's tracks are looked up at once.
const LOOKUPS_PER_BATCH = 4;

const COVER_PATTERN =
  /karaok|tribute|in the style of|made famous|originally performed|cover version|backing track|instrumental version|lullab|berceuse|\bremix\b/i;

function normalize(text = "") {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// "Take On Me - 2015 Remaster", "Let It Go (From "Frozen")" and "Let It Go"
// all collapse onto the same key, so a song only counts once however many
// albums/versions it was found on.
function titleKey(name = "") {
  return normalize(
    name.replace(/\s*[([].*?[)\]]/g, "").replace(/\s+-\s+.*$/, "")
  );
}

function artistNames(track) {
  return (track.artists || []).map(({ name }) => name || "");
}

function isCover(track) {
  return [track.name, track.album?.name, ...artistNames(track)].some(
    (value) => value && COVER_PATTERN.test(value)
  );
}

// candidates: [{ track, weight, editorial }], in any order. Returns the
// playable pool: theme-matching, no covers, one version per song (the
// heaviest), and — unless free text asked for it — a bounded number of
// songs per artist so a single artist can't take over the whole playlist.
function selectCandidates(candidates, theme) {
  const byWeight = [...candidates].sort((a, b) => b.weight - a.weight);
  const seenIds = new Set();
  const seenTitles = new Set();
  const perArtist = new Map();

  return byWeight.filter(({ track }) => {
    if (!track?.uri || seenIds.has(track.id) || isCover(track)) {
      return false;
    }

    const title = titleKey(track.name);
    if (title && seenTitles.has(title)) {
      return false;
    }

    const artist = normalize(artistNames(track)[0]);
    if (!theme.text && (perArtist.get(artist) || 0) >= MAX_TRACKS_PER_ARTIST) {
      return false;
    }

    seenIds.add(track.id);
    if (title) seenTitles.add(title);
    perArtist.set(artist, (perArtist.get(artist) || 0) + 1);

    return true;
  });
}

// Top search results are the provider's best matches (relevance and
// popularity combined), so weight decays with rank: deep results can still
// be drawn, just less often.
function searchWeight(rank) {
  return SEARCH_WEIGHT / Math.sqrt(1 + rank);
}

async function collectCandidates(musicProvider, theme, count) {
  const target = count * CANDIDATE_POOL_FACTOR;
  const candidates = [];
  const hasEnough = () => selectCandidates(candidates, theme).length >= target;

  if (musicProvider.getEditorialTracks) {
    const editorialTracks = await musicProvider
      .getEditorialTracks(theme.terms)
      .catch(() => []);

    editorialTracks.forEach((track) =>
      candidates.push({ track, weight: EDITORIAL_WEIGHT, editorial: true })
    );

    if (hasEnough()) {
      return candidates;
    }
  }

  const pageSize = musicProvider.searchPageSize;

  // Pages are fetched a few at a time, in parallel: the offsets are known up
  // front (pageSize is the provider's own ceiling), and stopping between
  // rounds avoids hammering the API once the pool is full.
  for (let firstPage = 0; firstPage < MAX_PAGES_PER_QUERY; firstPage += PAGES_PER_ROUND) {
    const pages = await Promise.all(
      Array.from(
        { length: Math.min(PAGES_PER_ROUND, MAX_PAGES_PER_QUERY - firstPage) },
        (_, index) => firstPage + index
      ).map((page) =>
        musicProvider
          .search(theme.terms, { limit: pageSize, offset: page * pageSize })
          .then((result) => ({ page, items: result?.items || [] }))
      )
    );

    pages.forEach(({ page, items }) => {
      items.forEach((track, index) => {
        const rank = page * pageSize + index;
        candidates.push({ track, weight: searchWeight(rank) });
      });
    });

    if (pages.some(({ items }) => items.length < pageSize) || hasEnough()) {
      break;
    }
  }

  return candidates;
}

// Weighted random sampling without replacement (Efraimidis–Spirakis): each
// item draws random^(1/weight) and the highest keys win, so heavier
// (editorial, top-ranked) tracks are favored without the pick being fixed.
function weightedSample(candidates, count) {
  return candidates
    .map((candidate) => ({
      candidate,
      key: Math.random() ** (1 / candidate.weight),
    }))
    .sort((a, b) => b.key - a.key)
    .slice(0, count)
    .map(({ candidate }) => candidate);
}

// Fisher-Yates: the sample above comes out heaviest-first, so the play order
// is reshuffled to not front-load every big hit.
function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function isSameSong(track, { title, performers }) {
  const artists = artistNames(track).map(normalize);

  return (
    !!track.uri &&
    !isCover(track) &&
    titleKey(track.name) === titleKey(title) &&
    performers
      .map(normalize)
      .some((performer) =>
        artists.some(
          (artist) => artist.includes(performer) || performer.includes(artist)
        )
      )
  );
}

// The provider's version of a theme's track, or undefined when it has none:
// the audio validated in the backstage, else the best match of a search.
export async function findTrack(musicProvider, wanted) {
  const audioId = wanted.audioIds?.[musicProvider.id];
  const validated = audioId && (await musicProvider.getTrack(audioId));

  if (validated) {
    return validated;
  }

  const result = await musicProvider.search(
    `${wanted.title} ${wanted.performers[0]}`,
    { limit: musicProvider.searchPageSize, offset: 0 }
  );

  return result?.items?.find((track) => isSameSong(track, wanted));
}

// The game shows a theme's track under the title and performers written in
// the backstage, not the provider's ("... - 2011 Remaster").
function withThemeNames(track, { title, performers }) {
  return {
    ...track,
    name: title,
    artists: performers.map((name) => ({ name })),
    fromTheme: true,
  };
}

// Draws the theme's own tracks at random until `count` of them were found at
// the provider, looking up no more of them than it takes.
async function pickThemeTracks(musicProvider, tracks, count) {
  const remaining = shuffle(tracks);
  const picked = [];

  while (picked.length < count && remaining.length > 0) {
    const batch = remaining.splice(
      0,
      Math.min(LOOKUPS_PER_BATCH, count - picked.length)
    );
    const found = await Promise.all(
      batch.map(async (wanted) => {
        const track = await findTrack(musicProvider, wanted);

        return track && withThemeNames(track, wanted);
      })
    );

    found.forEach((track) => {
      if (track && !takenBy(picked)(track)) {
        picked.push({ track, weight: EDITORIAL_WEIGHT, editorial: true });
      }
    });
  }

  return picked;
}

function takenBy(candidates) {
  const ids = new Set(candidates.map(({ track }) => track.id));
  const titles = new Set(candidates.map(({ track }) => titleKey(track.name)));

  return (track) => ids.has(track.id) || titles.has(titleKey(track.name));
}

// Resolves with up to `count` picked candidates ({ track, weight,
// editorial }) in play order — fewer means the theme didn't have enough
// matching songs, which the caller reports. Weight and source are kept
// alongside each track for the dev-only track list (TrackListDebug).
async function generateThemePlaylist(musicProvider, theme, count) {
  const own = theme.managed
    ? await pickThemeTracks(musicProvider, theme.tracks, count)
    : [];

  if (theme.locked || own.length >= count) {
    return shuffle(own);
  }

  const isTaken = takenBy(own);
  const candidates = await collectCandidates(musicProvider, theme, count);
  const pool = selectCandidates(candidates, theme).filter(
    ({ track }) => !isTaken(track)
  );

  return shuffle([...own, ...weightedSample(pool, count - own.length)]);
}

export { generateThemePlaylist, selectCandidates, titleKey };
