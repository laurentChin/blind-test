import fs from "node:fs";
import path from "node:path";

const TOKENS_DIR = __dirname;
const LEGACY_TOKENS = path.join(__dirname, "..", "..", "styles", "tokens.css");

const declaredNames = (css) =>
  new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(([, name]) => name));

const designSystemNames = new Set(
  fs
    .readdirSync(TOKENS_DIR)
    .filter((file) => file.endsWith(".css"))
    .flatMap((file) => [
      ...declaredNames(fs.readFileSync(path.join(TOKENS_DIR, file), "utf8")),
    ]),
);

// Both files are loaded on :root, so a name in both would take whichever
// comes last, for the whole app. The design system wins: the legacy file
// must not declare any of its names.
describe("legacy tokens", () => {
  it("declare no name the design system defines", () => {
    const legacy = declaredNames(fs.readFileSync(LEGACY_TOKENS, "utf8"));
    const duplicates = [...legacy].filter((name) =>
      designSystemNames.has(name),
    );

    expect(duplicates).toEqual([]);
  });
});
