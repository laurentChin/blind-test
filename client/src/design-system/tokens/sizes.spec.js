import fs from "node:fs";
import path from "node:path";

const DESIGN_SYSTEM_DIR = path.join(__dirname, "..");
const sizes = fs.readFileSync(path.join(__dirname, "sizes.css"), "utf8");

const definitions = Object.fromEntries(
  [...sizes.matchAll(/(--image-size-[\w-]+):\s*(\d+)px/g)].map(
    ([, name, value]) => [name, Number(value)],
  ),
);

const stylesheets = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return stylesheets(file);
    return file.endsWith(".css") ? [file] : [];
  });

// The names moved one step when the Figma scale did: `xs` was 30 and is 40,
// `2xs` was 20 and is 30. A stylesheet still written for the old scale would
// not fail, it would draw at the wrong size — so the scale is pinned here.
describe("image size tokens", () => {
  it("holds the scale of the Figma Size collection", () => {
    expect(definitions).toEqual({
      "--image-size-3xs": 20,
      "--image-size-2xs": 30,
      "--image-size-xs": 40,
      "--image-size-sm": 48,
      "--image-size-md": 64,
      "--image-size-lg": 90,
      "--image-size-xl": 130,
      "--image-size-2xl": 180,
    });
  });

  it.each(
    stylesheets(DESIGN_SYSTEM_DIR).map((file) => [
      path.relative(DESIGN_SYSTEM_DIR, file),
      file,
    ]),
  )("%s only uses sizes the scale defines", (_name, file) => {
    const css = fs.readFileSync(file, "utf8");
    const used = [...css.matchAll(/var\((--image-size-[\w-]+)\)/g)].map(
      ([, name]) => name,
    );

    used.forEach((name) => expect(definitions).toHaveProperty([name]));
  });

  it("sizes the icons from the 30 step and the caption icon from the 20 one", () => {
    const icon = fs.readFileSync(
      path.join(DESIGN_SYSTEM_DIR, "Icon", "Icon.css"),
      "utf8",
    );

    expect(icon).toMatch(/--icon-size:\s*var\(--image-size-2xs\)/);
    expect(icon).toMatch(
      /data-size="3xs"\]\s*\{\s*--icon-size:\s*var\(--image-size-3xs\)/,
    );
  });
});
