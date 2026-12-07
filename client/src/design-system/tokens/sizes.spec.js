import fs from "node:fs";
import path from "node:path";

const DESIGN_SYSTEM_DIR = path.join(__dirname, "..");
const sizes = fs.readFileSync(path.join(__dirname, "sizes.css"), "utf8");

const definitions = Object.fromEntries(
  [...sizes.matchAll(/(--size-\d+):\s*(\d+)px/g)].map(([, name, value]) => [
    name,
    Number(value),
  ]),
);

const stylesheets = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return stylesheets(file);
    return file.endsWith(".css") ? [file] : [];
  });

// A `--size-N` token is named after its value and never changes it: a new size
// is a new token, nothing shifts.
describe("size tokens", () => {
  it("holds the scale of the Figma Size collection", () => {
    expect(definitions).toEqual({
      "--size-20": 20,
      "--size-30": 30,
      "--size-40": 40,
      "--size-48": 48,
      "--size-56": 56,
      "--size-64": 64,
      "--size-90": 90,
      "--size-130": 130,
      "--size-180": 180,
    });
  });

  it.each(
    stylesheets(DESIGN_SYSTEM_DIR).map((file) => [
      path.relative(DESIGN_SYSTEM_DIR, file),
      file,
    ]),
  )("%s only uses sizes the scale defines", (_name, file) => {
    const css = fs.readFileSync(file, "utf8");
    const used = [...css.matchAll(/var\((--size-[\w-]+)\)/g)].map(
      ([, name]) => name,
    );

    used.forEach((name) => expect(definitions).toHaveProperty([name]));
  });

  it("names every size after its value", () => {
    Object.entries(definitions).forEach(([name, value]) => {
      expect(name).toBe(`--size-${value}`);
    });
  });

  it("sizes the icons from the 30 step and the caption icon from the 20 one", () => {
    const icon = fs.readFileSync(
      path.join(DESIGN_SYSTEM_DIR, "Icon", "Icon.css"),
      "utf8",
    );

    expect(icon).toMatch(/--icon-size:\s*var\(--size-30\)/);
    expect(icon).toMatch(
      /data-size="20"\]\s*\{\s*--icon-size:\s*var\(--size-20\)/,
    );
  });
});
