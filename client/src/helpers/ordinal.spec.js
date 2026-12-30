import ordinal from "@helpers/ordinal";

describe("ordinal", () => {
  it("writes the first rank as 1er", () => {
    expect(ordinal(1)).toBe("1er");
  });

  it.each([
    [2, "2e"],
    [3, "3e"],
    [11, "11e"],
    [21, "21e"],
  ])("writes rank %i as %s", (rank, written) => {
    expect(ordinal(rank)).toBe(written);
  });
});
