import React from "react";
import { render, act, fireEvent } from "@testing-library/react";
import { Play } from "@pages/Session/Play";
import { TopBarActionContext } from "@contexts/TopBarAction";
import { VICTORY_DURATION } from "@components/Victory/Victory";

let mockListeners = {};
let mockSocket = {};

window.Notification = jest.fn();
// jsdom draws nothing: the confetti then has no context to draw on.
HTMLCanvasElement.prototype.getContext = () => null;

describe("<Play />", () => {
  beforeEach(() => {
    mockSocket = {
      emit: jest.fn((event, data, callback) => {
        (mockListeners[event] || []).forEach((listener) => listener(data));
        if (callback) {
          callback();
        }
      }),
      on: jest.fn((event, callback) => {
        if (!mockListeners[event]) {
          mockListeners[event] = [];
        }
        mockListeners[event].push(callback);
      }),
      off: jest.fn((event, callback) => {
        mockListeners[event] = (mockListeners[event] || []).filter(
          (listener) => listener !== callback
        );
      }),
    };
  });

  afterEach(() => {
    mockListeners = {};
    jest.clearAllMocks();
  });

  it("should tell the stylesheet how tall the titles are, for the record to give a long one room", () => {
    let resize;
    const disconnect = jest.fn();
    window.ResizeObserver = jest.fn((callback) => {
      resize = callback;
      return { observe: jest.fn(), disconnect };
    });

    const { container, getByTestId, unmount } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
      />
    );

    Object.defineProperty(getByTestId("game-titles"), "offsetHeight", {
      value: 150,
    });
    act(() => resize());

    expect(
      container
        .querySelector(".game-screen")
        .style.getPropertyValue("--game-titles-height")
    ).toBe("150px");

    unmount();
    expect(disconnect).toHaveBeenCalled();
    delete window.ResizeObserver;
  });

  it("should give the player who buzzed their countdown, and stop the buzzer", async () => {
    const { getByTestId } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
      />
    );

    expect(getByTestId("game-titles")).toHaveTextContent("Écoute ce son");
    expect(getByTestId("challenge-button")).not.toBeDisabled();

    await act(async () => {
      mockSocket.emit("challengersUpdate", [
        {
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        },
      ]);
      mockSocket.emit("lockChallenge", "player-12345");
    });

    expect(getByTestId("game-titles")).toHaveTextContent("Alors, c’est quoi ?");
    expect(getByTestId("challenge-button")).toBeDisabled();
  });

  it("should tell the parent of a buzz at once, before the server answers", () => {
    const onBuzz = jest.fn();
    mockSocket.emit = jest.fn(() => expect(onBuzz).toHaveBeenCalledTimes(1));
    const { getByTestId } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
        onBuzz={onBuzz}
      />
    );

    fireEvent.click(getByTestId("challenge-button"));

    expect(mockSocket.emit).toHaveBeenCalledWith(
      "challenge",
      expect.anything(),
      expect.any(Function)
    );
    expect(onBuzz).toHaveBeenCalledTimes(1);
  });

  it("should count down the configured time on the record once a challenge is locked", async () => {
    const { getByRole } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
        timerSeconds={7}
      />
    );

    await act(async () => {
      mockSocket.emit("lockChallenge", "player-12345");
    });

    expect(getByRole("img", { name: "Temps restant : 7 secondes" })).toBeTruthy();
  });

  it("should unfreeze everyone and put the timed-out challenger on cooldown when the timer expires", async () => {
    jest.useFakeTimers();

    const { getByTestId } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
        cooldownSeconds={2}
      />
    );

    await act(async () => {
      mockSocket.emit("lockChallenge", "player-12345");
    });

    expect(getByTestId("challenge-button")).toBeDisabled();

    await act(async () => {
      mockSocket.emit("challengeTimedOut", "player-12345");
    });

    expect(getByTestId("challenge-button")).toBeDisabled();
    expect(getByTestId("game-titles")).toHaveTextContent("Trop tard...");

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    expect(getByTestId("challenge-button")).not.toBeDisabled();
    expect(getByTestId("game-titles")).toHaveTextContent("Écoute ce son");

    jest.useRealTimers();
  });

  it("should just unfreeze other players, without a cooldown, when someone else's timer expires", async () => {
    const { getByTestId } = render(
      <Play
        sessionUuid="session-12345"
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        socket={mockSocket}
        onLeave={jest.fn}
        challengers={[]}
      />
    );

    await act(async () => {
      mockSocket.emit("lockChallenge", "other-player");
    });

    expect(getByTestId("challenge-button")).toBeDisabled();

    await act(async () => {
      mockSocket.emit("challengeTimedOut", "other-player");
    });

    expect(getByTestId("challenge-button")).not.toBeDisabled();
  });

  const renderInMenu = async (props) => {
    let openMenu;
    const setAction = (action) => {
      openMenu = action?.onClick;
    };
    const utils = render(
      <TopBarActionContext.Provider value={setAction}>
        <Play
          sessionUuid="session-12345"
          socket={mockSocket}
          player={{
            uuid: "player-12345",
            name: "bob",
            avatar: "losange-rose",
          }}
          challengers={[]}
          {...props}
        />
      </TopBarActionContext.Provider>,
    );
    const open = () => act(async () => openMenu());
    await open();

    return { ...utils, openMenu: open };
  };

  it("should let the player leave in two presses, with no other dialog", async () => {
    const onLeave = jest.fn();
    const { getByRole, getAllByRole } = await renderInMenu({ onLeave });

    fireEvent.click(getByRole("button", { name: "Quitter la partie" }));

    expect(getAllByRole("dialog")).toHaveLength(1);
    expect(getByRole("dialog", { name: "Classement" })).toBeInTheDocument();
    expect(onLeave).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(getByRole("button", { name: "Confirmer le départ" }));
    });

    expect(mockSocket.emit).toHaveBeenCalledWith(
      "leave",
      { sessionUuid: "session-12345", playerUuid: "player-12345" },
      expect.any(Function),
    );
    expect(onLeave).toHaveBeenCalledWith(undefined);
  });

  it("should let the host stop the game in two presses, with no other dialog", async () => {
    const onLeave = jest.fn();
    const { getByRole, getAllByRole } = await renderInMenu({
      onLeave,
      isHost: true,
    });

    fireEvent.click(getByRole("button", { name: "Stopper la partie" }));

    expect(getAllByRole("dialog")).toHaveLength(1);
    expect(onLeave).not.toHaveBeenCalled();

    fireEvent.click(getByRole("button", { name: "Confirmer l’arrêt" }));

    expect(onLeave).toHaveBeenCalledWith(undefined);
  });

  it("should ask again when the menu is closed, then opened again", async () => {
    const { getByRole, openMenu } = await renderInMenu({ onLeave: jest.fn() });
    fireEvent.click(getByRole("button", { name: "Quitter la partie" }));

    fireEvent.click(getByRole("button", { name: "Retour au jeu" }));
    await openMenu();

    expect(
      getByRole("button", { name: "Quitter la partie" }),
    ).not.toHaveAttribute("inert");
    expect(
      getByRole("button", { name: "Confirmer le départ" }),
    ).toHaveAttribute("inert");
  });

  it("should call onLeave callback when session is closed by the master", () => {
    const onLeaveCb = jest.fn();

    render(
      <Play
        sessionUuid="session-12345"
        onLeave={onLeaveCb}
        socket={mockSocket}
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        challengers={[]}
      />
    );

    mockSocket.emit('sessionClosedByMaster', jest.fn)

    expect(onLeaveCb).toHaveBeenCalledWith("closed");
  });

  it("should stop listening for the session being closed once unmounted", () => {
    const onLeaveCb = jest.fn();

    const { unmount } = render(
      <Play
        sessionUuid="session-12345"
        onLeave={onLeaveCb}
        socket={mockSocket}
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        challengers={[]}
      />
    );

    unmount();
    mockSocket.emit('sessionClosedByMaster')

    expect(onLeaveCb).not.toHaveBeenCalled();
  });

  it("should call onLeave callback when a challenge reveals the session does not exist anymore", () => {
    const onLeaveCb = jest.fn();
    mockSocket.emit = jest.fn((event, data, callback) => {
      if (event === "challenge") {
        callback({ rejected: true, error: "sessionNotFound" });
      }
    });

    const { getByTestId } = render(
      <Play
        sessionUuid="session-12345"
        onLeave={onLeaveCb}
        socket={mockSocket}
        player={{
          uuid: "player-12345",
          name: "bob",
          avatar: "losange-rose",
        }}
        challengers={[]}
      />
    );

    fireEvent.click(getByTestId('challenge-button'))

    expect(onLeaveCb).toHaveBeenCalledWith("lost");
  });

  describe("mode='everybodyPlays'", () => {
    const player = {
      uuid: "player-12345",
      name: "bob",
      avatar: "losange-rose",
    };

    describe("when the answer timer ends", () => {
      const fadeOf = (container) =>
        parseFloat(
          container
            .querySelector(".vinyle-beats")
            .style.getPropertyValue("--vinyle-beats-fade") || "0",
        );

      const timeOut = async (uuid) => {
        const utils = render(
          <Play
            mode="everybodyPlays"
            sessionUuid="session-12345"
            player={player}
            socket={mockSocket}
            onLeave={jest.fn()}
            challengers={[]}
          />,
        );
        await act(async () => {
          mockSocket.emit("lockChallenge", uuid);
        });
        await act(async () => {
          mockSocket.emit("challengeTimedOut", uuid);
        });
        act(() => {
          jest.advanceTimersByTime(400);
        });
        return utils;
      };

      const { matchMedia } = window;

      beforeEach(() => {
        jest.useFakeTimers();
        window.matchMedia = jest.fn().mockReturnValue({ matches: false });
        jest.spyOn(console, "warn").mockImplementation(() => {});
      });

      afterEach(() => {
        jest.useRealTimers();
        window.matchMedia = matchMedia;
        console.warn.mockRestore();
      });

      it("sends the waves of the gong out from under the record of the other players", async () => {
        const { container } = await timeOut("other-player");

        expect(fadeOf(container)).toBeGreaterThan(0.5);
        expect(
          container.querySelector(".vinyle").getAttribute("data-type"),
        ).toBe("timer-disabled");
      });

      it("turns the record over, with no waves, for the player who buzzed", async () => {
        const { container } = await timeOut("player-12345");

        expect(fadeOf(container)).toBe(0);
      });
    });

    it("should count down on the record once this player is locked in, then auto-reveal the score buttons once the timer times out", async () => {
      const { getByTestId, getByRole, queryByTestId, container } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", {
          track: {
            name: "Hallelujah",
            artists: "Jeff Buckley",
            image: "https://img/cover.jpg",
          },
        });
        mockSocket.emit("lockChallenge", "player-12345");
      });

      expect(getByTestId("challenge-button")).toBeDisabled();
      expect(
        getByRole("img", { name: "Temps restant : 5 secondes" }),
      ).toBeTruthy();
      expect(queryByTestId("self-score-none-btn")).toBeFalsy();

      await act(async () => {
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      // The record turns over to its cover.
      expect(getByTestId("revealed-track")).toHaveTextContent("Jeff Buckley");
      expect(getByTestId("revealed-track")).toHaveTextContent("Hallelujah");
      expect(
        container.querySelector(".vinyle").getAttribute("aria-label"),
      ).toBe("Pochette de l’album");
      expect(getByTestId("self-score-none-btn")).toBeInTheDocument();
      expect(getByTestId("self-score-almost-btn")).toBeInTheDocument();
      expect(getByTestId("self-score-full-btn")).toBeInTheDocument();
    });

    it("should name the player who has the buzzer, when it is someone else", async () => {
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("challengersUpdate", [
          { uuid: "other-player", name: "alice", avatar: "losange-rose" },
        ]);
        mockSocket.emit("lockChallenge", "other-player");
      });

      expect(getByTestId("challenge-button")).toBeDisabled();
      expect(getByTestId("game-titles")).toHaveTextContent("alice répond");

      await act(async () => {
        mockSocket.emit("challengerRelease", []);
      });

      expect(getByTestId("game-titles")).toHaveTextContent("Écoute ce son");
    });

    it("should emit setScore with the configured points when a score button is clicked", async () => {
      mockSocket.on("setScore", jest.fn());
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          almostPoints={0.5}
          fullPoints={2}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah", artists: "Jeff Buckley" } });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      fireEvent.click(getByTestId("self-score-full-btn"));

      expect(mockSocket.emit).toHaveBeenCalledWith("setScore", {
        sessionUuid: "session-12345",
        playerUuid: "player-12345",
        score: 2,
        track: { name: "Hallelujah", artists: "Jeff Buckley" },
      });
    });

    it("should celebrate an answer without a sound, which the host's device plays", async () => {
      window.AudioContext = jest.fn();
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah", artists: "Jeff Buckley" } });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });
      fireEvent.click(getByTestId("self-score-full-btn"));

      expect(getByTestId("victory")).toBeTruthy();
      expect(window.AudioContext).not.toHaveBeenCalled();
      delete window.AudioContext;
    });

    it("should emit markWrongAnswer, then lock this player out, when 'Rien' is clicked", async () => {
      mockSocket.on("markWrongAnswer", jest.fn());
      const { getByTestId, queryByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah", artists: "Jeff Buckley" } });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      fireEvent.click(getByTestId("self-score-none-btn"));

      expect(mockSocket.emit).toHaveBeenCalledWith("markWrongAnswer", {
        sessionUuid: "session-12345",
        playerUuid: "player-12345",
      });

      await act(async () => {
        mockSocket.emit("challengerRelease", []);
      });

      // The same track keeps playing for the others: no answer shown, and no
      // way back to the buzzer until the next one.
      expect(getByTestId("game-titles")).toHaveTextContent("Et c’est un fail...");
      expect(getByTestId("challenge-button")).toBeDisabled();
      expect(queryByTestId("revealed-track")).toBeFalsy();
      expect(queryByTestId("self-score-full-btn")).toBeFalsy();

      // A genuinely new track (someone else eventually got it, or the host
      // skipped) brings back the normal play screen.
      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Yesterday", artists: "The Beatles" } });
      });

      expect(getByTestId("challenge-button")).not.toBeDisabled();
    });

    it("should broadcast the answer reveal to a player who never challenged, without any score buttons", async () => {
      const bystander = {
        uuid: "player-bystander",
        name: "alice",
        avatar: "losange-rose",
      };
      const { getByTestId, queryByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={bystander}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah", artists: "Jeff Buckley" } });
        // Someone else buzzes in and answers — this player never does.
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeResult", {
          score: 1,
          track: { name: "Hallelujah", artists: "Jeff Buckley", image: "https://img/cover.jpg" },
        });
      });

      expect(getByTestId("revealed-track")).toHaveTextContent("Hallelujah");
      expect(queryByTestId("self-score-none-btn")).toBeFalsy();
      expect(queryByTestId("self-score-almost-btn")).toBeFalsy();
      expect(queryByTestId("self-score-full-btn")).toBeFalsy();
      expect(queryByTestId("toggle-play-pause-btn")).toBeFalsy();
      expect(queryByTestId("skip-track-btn")).toBeFalsy();
    });

    it.each([
      ["someone else", "player-99999", 2, "👏 Bravo à Marc qui marque 2 points"],
      ["someone else", "player-99999", 0.5, "👏 Bravo à Marc qui marque 0,5 point"],
      ["this player", "player-12345", 1, "👏 Bravo, tu marques 1 point"],
    ])("should say who scored once %s (%s) won %s", async (_, uuid, score, text) => {
      const { getByText } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("challengeResult", {
          score,
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
          winner: { uuid, name: "Marc", score },
        });
      });

      expect(getByText(text)).toBeInTheDocument();
    });

    it("should still say who scored after a reconnection during the reveal", () => {
      const { getByText } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          restoredState={{
            currentTrack: { name: "Hallelujah", artists: "Jeff Buckley" },
            roundRevealed: true,
            roundWinner: { uuid: "player-99999", name: "Marc", score: 2 },
          }}
        />
      );

      expect(
        getByText("👏 Bravo à Marc qui marque 2 points"),
      ).toBeInTheDocument();
    });

    it("should keep the music controls for the host once the answer is revealed to everyone", async () => {
      const onTogglePlay = jest.fn();
      const onSkipTrack = jest.fn();
      const { getByTestId, getByRole, queryByText } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          isHost
          isPaused={false}
          onTogglePlay={onTogglePlay}
          onSkipTrack={onSkipTrack}
        />
      );

      await act(async () => {
        mockSocket.emit("challengeResult", {
          score: 1,
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
        });
      });

      expect(getByTestId("revealed-track")).toHaveTextContent("Hallelujah");
      expect(queryByText("Titre suivant")).toBeFalsy();

      fireEvent.click(getByRole("button", { name: "Mettre en pause" }));
      fireEvent.click(getByRole("button", { name: "Passer au titre suivant" }));

      expect(onTogglePlay).toHaveBeenCalledTimes(1);
      expect(onSkipTrack).toHaveBeenCalledTimes(1);
    });

    it("should hide the music controls while the host chooses what they found, and during their celebration", async () => {
      jest.useFakeTimers();
      const { getByTestId, queryByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          isHost
          onTogglePlay={jest.fn()}
          onSkipTrack={jest.fn()}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah" } });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      expect(queryByTestId("toggle-play-pause-btn")).toBeFalsy();

      fireEvent.click(getByTestId("self-score-full-btn"));
      await act(async () => {
        mockSocket.emit("challengeResult", {
          score: 1,
          track: { name: "Hallelujah" },
        });
      });

      expect(getByTestId("victory")).toBeInTheDocument();
      expect(queryByTestId("toggle-play-pause-btn")).toBeFalsy();
      expect(queryByTestId("skip-track-btn")).toBeFalsy();

      act(() => jest.advanceTimersByTime(VICTORY_DURATION));

      expect(getByTestId("toggle-play-pause-btn")).toBeInTheDocument();
      expect(getByTestId("skip-track-btn")).toBeInTheDocument();
      jest.useRealTimers();
    });

    describe("when nobody found the track", () => {
      const track = {
        name: "Hallelujah",
        artists: "Jeff Buckley",
        image: "https://img/cover.jpg",
      };
      const renderHost = (props) =>
        render(
          <Play
            mode="everybodyPlays"
            sessionUuid="session-12345"
            player={player}
            socket={mockSocket}
            onLeave={jest.fn()}
            challengers={[{ ...player, name: "bob", score: 0 }]}
            isHost
            onTogglePlay={jest.fn()}
            onSkipTrack={jest.fn()}
            {...props}
          />
        );

      beforeEach(() => jest.useFakeTimers());
      afterEach(() => jest.useRealTimers());

      it("should say \"Et c’était…\" on the dark backdrop, then show the answer", async () => {
        const { container, getByTestId, getByText, queryByTestId } = renderHost();

        await act(async () => {
          mockSocket.emit("trackReady", { track: { name: "Next one" } });
          mockSocket.emit("noWinnerReveal", {
            track,
            suspense: { seconds: 2, elapsed: 0 },
          });
        });

        const screen = container.querySelector(".game-screen");
        expect(screen.dataset.screen).toBe("suspense");
        expect(screen.dataset.dark).toBeDefined();
        expect(getByText("Et c’était…")).toBeInTheDocument();
        expect(queryByTestId("revealed-track")).toBeFalsy();
        expect(getByTestId("challenge-button")).toBeDisabled();
        // The host can skip at once, and play the track again.
        expect(getByTestId("toggle-play-pause-btn")).toBeInTheDocument();
        expect(getByTestId("skip-track-btn")).toBeInTheDocument();

        act(() => jest.advanceTimersByTime(2000));

        expect(screen.dataset.screen).toBe("reveal");
        expect(screen.dataset.dark).toBeDefined();
        expect(getByTestId("revealed-track")).toHaveTextContent("Jeff Buckley");
        expect(getByTestId("revealed-track")).toHaveTextContent("Hallelujah");
        expect(
          getByText("Personne n’a trouvé. Pas grave, on continue !")
        ).toBeInTheDocument();
        expect(getByTestId("skip-track-btn")).toBeInTheDocument();
      });

      it("should cut short the player who was answering", async () => {
        const { container, queryByTestId } = renderHost();

        await act(async () => {
          mockSocket.emit("trackReady", { track });
          mockSocket.emit("lockChallenge", "player-12345");
          mockSocket.emit("challengeTimedOut", "player-12345");
        });
        expect(queryByTestId("self-score-full-btn")).toBeInTheDocument();

        await act(async () => {
          mockSocket.emit("noWinnerReveal", {
            track,
            suspense: { seconds: 2, elapsed: 0 },
          });
        });

        expect(queryByTestId("self-score-full-btn")).toBeFalsy();
        expect(container.querySelector(".game-screen").dataset.screen).toBe(
          "suspense"
        );
      });

      it("should hide the play button when the revealed track can't be played again", async () => {
        const { queryByTestId, getByTestId } = renderHost({ canReplay: false });

        await act(async () => {
          mockSocket.emit("trackReady", { track });
          mockSocket.emit("noWinnerReveal", {
            track,
            suspense: { seconds: 2, elapsed: 0 },
          });
        });

        expect(queryByTestId("toggle-play-pause-btn")).toBeFalsy();
        expect(getByTestId("skip-track-btn")).toBeInTheDocument();
      });

      it("should keep skip on the last track until its answer, then open the final ranking", async () => {
        const { getByTestId, queryByTestId } = renderHost({
          totalTracks: 2,
          playedCount: 2,
        });

        await act(async () => {
          mockSocket.emit("trackReady", { track, playedCount: 2, totalTracks: 2 });
        });
        expect(getByTestId("skip-track-btn")).toBeInTheDocument();

        await act(async () => {
          mockSocket.emit("noWinnerReveal", {
            track,
            suspense: { seconds: 2, elapsed: 0 },
          });
        });
        const dialog = getByTestId("final-score-dialog");
        expect(queryByTestId("skip-track-btn")).toBeFalsy();
        expect(dialog.open).toBeFalsy();

        act(() => jest.advanceTimersByTime(2000));

        expect(dialog.open).toBeTruthy();
      });

      it.each([
        ["during \"Et c’était…\"", { seconds: 2, elapsed: 1.5 }, "suspense"],
        ["during the answer", null, "reveal"],
      ])("should restore the right screen after a reload %s", (_, suspense, expected) => {
        const { container } = renderHost({
          restoredState: {
            currentTrack: track,
            roundRevealed: true,
            roundWinner: null,
            suspense,
          },
        });
        const screen = container.querySelector(".game-screen");

        expect(screen.dataset.screen).toBe(expected);

        act(() => jest.advanceTimersByTime(500));

        expect(screen.dataset.screen).toBe("reveal");
      });

      it("should let everyone buzz again once the next track counts down", async () => {
        const { container } = renderHost();

        await act(async () => {
          mockSocket.emit("trackReady", { track });
          mockSocket.emit("noWinnerReveal", {
            track,
            suspense: { seconds: 2, elapsed: 0 },
          });
          mockSocket.emit("countdownStarted", { seconds: 3, kind: "next" });
          mockSocket.emit("trackReady", { track: { name: "Next one" } });
        });
        act(() => jest.advanceTimersByTime(3000));

        expect(container.querySelector(".game-screen").dataset.screen).not.toMatch(
          /suspense|reveal/
        );
      });
    });

    it("should hide the skip button and show the final scores dialog once the last track's answer is revealed", async () => {
      const onSkipTrack = jest.fn();
      const { getByTestId, queryByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[
            { uuid: "player-12345", name: "bob", score: 2 },
            { uuid: "player-99999", name: "alice", score: 3 },
          ]}
          isHost
          onTogglePlay={jest.fn()}
          onSkipTrack={onSkipTrack}
          totalTracks={2}
          playedCount={2}
        />
      );

      await act(async () => {
        mockSocket.emit("trackReady", {
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
          playedCount: 2,
          totalTracks: 2,
        });
        mockSocket.emit("challengeResult", {
          score: 1,
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
        });
      });

      expect(getByTestId("toggle-play-pause-btn")).toBeInTheDocument();
      expect(queryByTestId("skip-track-btn")).toBeFalsy();
      const dialog = getByTestId("final-score-dialog");
      expect(dialog.open).toBeTruthy();
      expect(dialog).toHaveTextContent("alice");
      expect(dialog).toHaveTextContent("3");
      expect(dialog).toHaveTextContent("bob");
      expect(dialog).toHaveTextContent("2");
    });

    it("should not show the final scores dialog until the self-scoring challenger has actually submitted a score, even on the last track", async () => {
      const { getByTestId, container } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[{ ...player, score: 0 }]}
          totalTracks={1}
          playedCount={1}
        />
      );

      const dialog = container.querySelector(".final-score-dialog");

      await act(async () => {
        mockSocket.emit("trackReady", {
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
          playedCount: 1,
          totalTracks: 1,
        });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      // Timer ran out and the answer is revealed to this challenger, but they
      // haven't clicked a score button yet — the dialog must stay hidden so
      // it doesn't cover those buttons.
      expect(dialog.open).toBeFalsy();
      expect(getByTestId("self-score-full-btn")).toBeInTheDocument();

      jest.useFakeTimers();
      fireEvent.click(getByTestId("self-score-full-btn"));

      // The server only reveals the round to everyone (challengeResult) once
      // the score is actually submitted.
      await act(async () => {
        mockSocket.emit("challengeResult", {
          score: 1,
          track: { name: "Hallelujah", artists: "Jeff Buckley" },
        });
      });

      // The celebration plays out first.
      expect(dialog.open).toBeFalsy();
      act(() => jest.advanceTimersByTime(VICTORY_DURATION));

      expect(dialog.open).toBeTruthy();
      expect(dialog.textContent).toContain("bob");
      jest.useRealTimers();
    });

    it("should disable buzzing when the server rejects a challenge as already-excluded", () => {
      mockSocket.on("challenge", jest.fn());
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      fireEvent.click(getByTestId("challenge-button"));

      const [, , ackCallback] = mockSocket.emit.mock.calls.find(
        ([event]) => event === "challenge"
      );

      act(() => {
        ackCallback({ rejected: true });
      });

      expect(getByTestId("challenge-button")).toBeDisabled();
    });

    it("should keep bystanders locked out while the challenger is mid-reveal, releasing them only once the challenger submits", async () => {
      const bystander = {
        uuid: "player-bystander",
        name: "alice",
        avatar: "losange-rose",
      };
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={bystander}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      await act(async () => {
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });

      // The challenger's own timer ran out, but they're still mid-reveal —
      // a bystander must not be handed the buzzer back until that's over,
      // or they could steal the round out from under the challenger.
      expect(getByTestId("challenge-button")).toBeDisabled();

      await act(async () => {
        mockSocket.emit("challengerRelease", []);
      });

      expect(getByTestId("challenge-button")).not.toBeDisabled();
    });

    it("should restore an in-progress lock, exclusion, and track on reconnect via restoredState", async () => {
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          restoredState={{
            currentChallenger: "player-12345",
            currentTrack: {
              name: "Hallelujah",
              artists: "Jeff Buckley",
              image: "https://img/cover.jpg",
            },
          }}
        />
      );

      // Reconnecting as the player who was mid-answer lands straight back
      // on the score buttons — the timer itself doesn't need restoring
      // since scoring is self-reported.
      expect(getByTestId("revealed-track")).toHaveTextContent("Hallelujah");
      expect(getByTestId("self-score-full-btn")).toBeInTheDocument();
    });

    it("should restore an already-excluded state on reconnect", () => {
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          restoredState={{ isExcluded: true }}
        />
      );

      expect(getByTestId("challenge-button")).toBeDisabled();
    });

    it("should reset the excluded/revealed state on a new track", async () => {
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
        />
      );

      fireEvent.click(getByTestId("challenge-button"));
      const [, , ackCallback] = mockSocket.emit.mock.calls.find(
        ([event]) => event === "challenge"
      );

      act(() => {
        ackCallback({ rejected: true });
      });

      expect(getByTestId("challenge-button")).toBeDisabled();

      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Yesterday", artists: "The Beatles" } });
      });

      expect(getByTestId("challenge-button")).not.toBeDisabled();
    });

    const answer = async (button, props) => {
      const utils = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          {...props}
        />
      );
      await act(async () => {
        mockSocket.emit("trackReady", { track: { name: "Hallelujah" } });
        mockSocket.emit("lockChallenge", "player-12345");
        mockSocket.emit("challengeTimedOut", "player-12345");
      });
      fireEvent.click(utils.getByTestId(button));

      return utils;
    };

    it.each([
      ["self-score-full-btn", "+ 2 points"],
      ["self-score-almost-btn", "+ 0,5 point"],
    ])("should celebrate the points won with %s", async (button, points) => {
      jest.useFakeTimers();
      const { getByTestId, queryByTestId } = await answer(button, {
        fullPoints: 2,
      });

      expect(getByTestId("victory")).toHaveTextContent(points);

      act(() => jest.advanceTimersByTime(VICTORY_DURATION));

      expect(queryByTestId("victory")).toBeFalsy();
      jest.useRealTimers();
    });

    it("should not celebrate a wrong answer", async () => {
      const { queryByTestId } = await answer("self-score-none-btn");

      expect(queryByTestId("victory")).toBeFalsy();
    });

    it("should count down before a track, then give the buzzer back", async () => {
      jest.useFakeTimers();
      const { getByTestId } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          totalTracks={3}
          playedCount={0}
        />
      );

      expect(getByTestId("game-titles")).toHaveTextContent("Ça va commencer");

      await act(async () => {
        mockSocket.emit("countdownStarted", { seconds: 3, kind: "start" });
      });

      expect(getByTestId("game-titles")).toHaveTextContent("C'est parti !");
      expect(getByTestId("song-progress")).toHaveTextContent("Titre 1/3");
      expect(getByTestId("challenge-button")).toBeDisabled();

      await act(async () => {
        mockSocket.emit("trackReady", {
          track: { name: "Hallelujah" },
          playedCount: 1,
        });
      });
      // The track cued during the countdown is the one it announced.
      expect(getByTestId("song-progress")).toHaveTextContent("Titre 1/3");
      await act(() => jest.advanceTimersByTimeAsync(3000));

      expect(getByTestId("game-titles")).toHaveTextContent("Écoute ce son");
      expect(getByTestId("challenge-button")).not.toBeDisabled();

      await act(async () => {
        mockSocket.emit("countdownStarted", { seconds: 3, kind: "next" });
      });

      expect(getByTestId("game-titles")).toHaveTextContent("Titre suivant");
      expect(getByTestId("song-progress")).toHaveTextContent("Titre 2/3");
      jest.useRealTimers();
    });

    it("should give the host, and only them, the music controls", async () => {
      const onTogglePlay = jest.fn();
      const onSkipTrack = jest.fn();
      const { getByRole } = render(
        <Play
          mode="everybodyPlays"
          sessionUuid="session-12345"
          player={player}
          socket={mockSocket}
          onLeave={jest.fn()}
          challengers={[]}
          isHost
          isPaused={false}
          onTogglePlay={onTogglePlay}
          onSkipTrack={onSkipTrack}
        />
      );

      fireEvent.click(getByRole("button", { name: "Mettre en pause" }));
      fireEvent.click(getByRole("button", { name: "Passer au titre suivant" }));

      expect(onTogglePlay).toHaveBeenCalled();
      expect(onSkipTrack).toHaveBeenCalled();
    });
  });
});
