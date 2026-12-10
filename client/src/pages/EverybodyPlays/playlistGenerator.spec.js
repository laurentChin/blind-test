import {
  generateThemePlaylist,
  selectCandidates,
  titleKey,
} from "@pages/EverybodyPlays/playlistGenerator";
import {
  buildCustomTheme,
  buildManagedTheme,
} from "@pages/EverybodyPlays/themes";

const nameSearch = { terms: "80s" };

let nextId = 0;
const track = ({ name, artist, album = "Album" }) => ({
  id: `id-${nextId}`,
  uri: `uri:${nextId++}`,
  name,
  artists: [{ name: artist }],
  album: { name: album },
});

const fromSearch = (tracks) =>
  tracks.map((candidate, rank) => ({ track: candidate, weight: 1 / (1 + rank) }));

const names = (selected) => selected.map(({ track: { name } }) => name);

describe("titleKey", () => {
  it("collapses remasters, featurings and soundtrack mentions onto the same song", () => {
    expect(titleKey("Take On Me - 2015 Remaster")).toBe("take on me");
    expect(titleKey('Let It Go (From "Frozen")')).toBe("let it go");
    expect(titleKey("Ça plane pour moi")).toBe("ca plane pour moi");
  });
});

describe("selectCandidates", () => {
  it("drops karaoke, tribute and 'made famous by' versions", () => {
    const selected = selectCandidates(
      fromSearch([
        track({ name: "Take On Me", artist: "a-ha" }),
        track({ name: "Africa", artist: "The Karaoke Channel" }),
        track({ name: "Jump", artist: "Hit Crew", album: "Made Famous by Van Halen" }),
        track({ name: "Billie Jean (Tribute Version)", artist: "Studio Band" }),
      ]),
      nameSearch
    );

    expect(names(selected)).toEqual(["Take On Me"]);
  });

  it("keeps only the best-ranked version of a song found several times", () => {
    const selected = selectCandidates(
      fromSearch([
        track({ name: "Girls Just Want to Have Fun", artist: "Cyndi Lauper" }),
        track({ name: "Girls Just Want to Have Fun - Remastered", artist: "Some Cover Band" }),
      ]),
      nameSearch
    );

    expect(selected.map(({ track: { artists } }) => artists[0].name)).toEqual([
      "Cyndi Lauper",
    ]);
  });

  it("caps songs per artist, unless free text asked for that artist", () => {
    const tracks = ["Hello", "Skyfall", "Rolling in the Deep"].map((name) =>
      track({ name, artist: "Adele" })
    );

    expect(selectCandidates(fromSearch(tracks), nameSearch)).toHaveLength(2);
    expect(
      selectCandidates(fromSearch(tracks), buildCustomTheme("Adele"))
    ).toHaveLength(3);
  });
});

describe("generateThemePlaylist with a managed theme", () => {
  const wanted = [
    { title: "Take On Me", performers: ["a-ha"], year: 1985 },
    { title: "Africa", performers: ["Toto"], year: 1982 },
  ];
  const theme = (locked) =>
    buildManagedTheme({ id: "t", name: "Eighties", locked, tracks: wanted });

  // Answers a track lookup with a cover first, and a search for the theme's
  // name with other songs.
  const provider = () => ({
    searchPageSize: 10,
    search: jest.fn(async (query) => {
      if (query === "Eighties") {
        return {
          items: [
            track({ name: "Jump", artist: "Van Halen" }),
            track({ name: "Africa", artist: "Toto" }),
          ],
        };
      }

      const { title, performers } = wanted.find((song) =>
        query.startsWith(song.title)
      );

      return {
        items: [
          track({ name: title, artist: "The Karaoke Channel" }),
          track({ name: `${title} - Remastered`, artist: performers[0] }),
        ],
      };
    }),
  });

  const artists = (picked) =>
    picked.map(({ track: { artists } }) => artists[0].name).sort();

  it("only plays the tracks of a locked theme, even when short", async () => {
    const musicProvider = provider();

    const picked = await generateThemePlaylist(musicProvider, theme(true), 5);

    expect(artists(picked)).toEqual(["Toto", "a-ha"]);
    expect(musicProvider.search).not.toHaveBeenCalledWith(
      "Eighties",
      expect.anything()
    );
  });

  it("tops an unlocked theme up from a search for its name, without repeats", async () => {
    const picked = await generateThemePlaylist(provider(), theme(false), 5);

    expect(artists(picked)).toEqual(["Toto", "Van Halen", "a-ha"]);
  });

  it("doesn't search the name when the theme's tracks are enough", async () => {
    const musicProvider = provider();

    const picked = await generateThemePlaylist(musicProvider, theme(false), 1);

    expect(picked).toHaveLength(1);
    expect(musicProvider.search).toHaveBeenCalledTimes(1);
  });
});

describe("a theme's validated audio", () => {
  const theme = {
    managed: true,
    locked: true,
    tracks: [
      {
        title: "Le Freak",
        performers: ["Chic"],
        audioIds: { spotify: "abc" },
      },
    ],
  };
  const providerTrack = {
    id: "abc",
    uri: "uri:abc",
    name: "Le Freak - 2018 Remaster",
    artists: [{ name: "CHIC" }],
  };

  const musicProvider = (validated) => ({
    id: "spotify",
    searchPageSize: 10,
    getTrack: jest.fn().mockResolvedValue(validated),
    search: jest.fn().mockResolvedValue({ items: [providerTrack] }),
  });

  it("is fetched by its id and shown under the theme's names", async () => {
    const provider = musicProvider(providerTrack);

    const [{ track }] = await generateThemePlaylist(provider, theme, 1);

    expect(provider.getTrack).toHaveBeenCalledWith("abc");
    expect(provider.search).not.toHaveBeenCalled();
    expect(track).toMatchObject({
      uri: "uri:abc",
      name: "Le Freak",
      artists: [{ name: "Chic" }],
    });
  });

  it("falls back to a search when the provider no longer has it", async () => {
    const provider = musicProvider(undefined);

    const [{ track }] = await generateThemePlaylist(provider, theme, 1);

    expect(provider.search).toHaveBeenCalled();
    expect(track.uri).toBe("uri:abc");
  });
});
