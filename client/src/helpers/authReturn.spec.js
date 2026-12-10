import { rememberAuthReturn, restoreAuthReturn } from "@helpers/authReturn";

const address = () => window.location.pathname + window.location.search;
const loadAt = (path) => {
  window.history.pushState({}, "", path);
  restoreAuthReturn();
};

describe("authReturn", () => {
  beforeEach(() => sessionStorage.clear());
  afterAll(() => window.history.pushState({}, "", "/"));

  it("brings a sign-in back to the screen that asked for it", () => {
    rememberAuthReturn("/backstage/themes/1");
    loadAt("/?code=abc");

    expect(address()).toBe("/backstage/themes/1?code=abc");
  });

  it("goes back without the provider when the sign-in is refused", () => {
    sessionStorage.setItem("musicProvider", "spotify");
    rememberAuthReturn("/backstage/themes/1");
    loadAt("/?error=access_denied");

    expect(address()).toBe("/backstage/themes/1");
    expect(sessionStorage.getItem("musicProvider")).toBe("");
  });

  it("only applies to the page load that follows", () => {
    rememberAuthReturn("/backstage/themes/1");
    loadAt("/backstage");
    loadAt("/?code=abc");

    expect(address()).toBe("/?code=abc");
  });
});
