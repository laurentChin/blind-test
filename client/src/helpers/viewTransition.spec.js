import { runViewTransition } from "@helpers/viewTransition";

describe("runViewTransition", () => {
  const root = document.documentElement;
  const { matchMedia } = window;

  const mockReducedMotion = (reduce) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: reduce });
  };

  afterEach(() => {
    delete document.startViewTransition;
    delete root.dataset.viewTransition;
    window.matchMedia = matchMedia;
  });

  describe("with view transitions", () => {
    let finish;

    beforeEach(() => {
      mockReducedMotion(false);
      document.startViewTransition = jest.fn((callback) => {
        callback();
        return {
          finished: new Promise((resolve) => {
            finish = resolve;
          }),
        };
      });
    });

    it("runs the update in a transition named on the root", () => {
      const update = jest.fn(() => {
        expect(root.dataset.viewTransition).toBe("top-bar");
      });

      runViewTransition("top-bar", update);

      expect(document.startViewTransition).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledTimes(1);
    });

    it("lets the name go once the transition is over", async () => {
      runViewTransition("top-bar", jest.fn());

      finish();
      await Promise.resolve();
      await Promise.resolve();

      expect(root.dataset.viewTransition).toBeUndefined();
    });

    it("leaves the name of a transition started meanwhile", async () => {
      runViewTransition("top-bar", jest.fn());
      const finishFirst = finish;
      runViewTransition("splash", jest.fn());

      finishFirst();
      await Promise.resolve();
      await Promise.resolve();

      expect(root.dataset.viewTransition).toBe("splash");
    });

    it("only runs the update when the user asks for reduced motion", () => {
      mockReducedMotion(true);
      const update = jest.fn();

      runViewTransition("top-bar", update);

      expect(document.startViewTransition).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledTimes(1);
      expect(root.dataset.viewTransition).toBeUndefined();
    });
  });

  it("only runs the update without view transitions", () => {
    const update = jest.fn();

    runViewTransition("top-bar", update);

    expect(update).toHaveBeenCalledTimes(1);
    expect(root.dataset.viewTransition).toBeUndefined();
  });
});
