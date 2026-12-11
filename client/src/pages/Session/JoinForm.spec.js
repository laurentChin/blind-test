import React from "react";
import { render, fireEvent, act, within } from "@testing-library/react";
import { JoinForm } from "@pages/Session/JoinForm";
import { AVATAR_IDS } from "@design-system/AvatarImage/AvatarImage";

let mockSocket;

const bob = { uuid: "qqqwqq-qeqeq-qeqw", name: "bob", avatar: "lotus-rose" };

const answers = {
  joinWaitingRoom: { challengers: [bob], takenAvatars: [bob.avatar] },
  join: {
    player: { uuid: "player-12345", avatar: "arcs-bleu" },
    sessionUuid: "session-12345",
  },
};

const mockEmit = (overrides = {}) =>
  jest.fn((event, _, callback) => callback({ ...answers, ...overrides }[event]));

const setup = (props = {}) => {
  const onJoin = jest.fn();
  const onSessionUnavailable = jest.fn();
  const utils = render(
    <JoinForm
      socket={mockSocket}
      onJoin={onJoin}
      onSessionUnavailable={onSessionUnavailable}
      sessionUuid="525452ee-5863-412f-b6e2-0cf9385c09e6"
      {...props}
    />,
  );
  const type = (value) =>
    fireEvent.change(utils.getByTestId("player-name-input"), {
      target: { value },
    });
  const submit = () => fireEvent.click(utils.getByTestId("join-session-btn"));

  return { ...utils, onJoin, onSessionUnavailable, type, submit };
};

const sentPlayer = () =>
  mockSocket.emit.mock.calls.find(([event]) => event === "join")?.[1].player;

describe("<JoinForm />", () => {
  beforeEach(() => {
    mockSocket = { emit: mockEmit(), on: jest.fn(), off: jest.fn() };
  });

  it("offers 10 avatars, the first one chosen, and none already taken", () => {
    const { getByRole, getAllByRole } = setup();

    const radios = within(getByRole("group", { name: "Avatar" })).getAllByRole(
      "radio",
    );

    expect(radios).toHaveLength(10);
    expect(radios[0]).toBeChecked();
    expect(radios.map((radio) => radio.value)).not.toContain(bob.avatar);
    expect(
      getAllByRole("button", { name: "Ajouter un avatar" }),
    ).toHaveLength(1);
  });

  it("adds and chooses an avatar with '+', until none is left", () => {
    const { getByRole, queryByRole, getAllByRole } = setup();

    fireEvent.click(getByRole("button", { name: "Ajouter un avatar" }));
    const radios = within(getByRole("group", { name: "Avatar" })).getAllByRole(
      "radio",
    );
    expect(radios).toHaveLength(11);
    expect(radios[10]).toBeChecked();

    for (let left = AVATAR_IDS.length - 1 - 11; left > 0; left -= 1) {
      fireEvent.click(getByRole("button", { name: "Ajouter un avatar" }));
    }

    expect(queryByRole("button", { name: "Ajouter un avatar" })).toBeNull();
    expect(getAllByRole("radio", { name: /^Avatar/ })).toHaveLength(
      AVATAR_IDS.length - 1,
    );
  });

  it("asks for a name before joining", () => {
    const { getByRole, submit } = setup();

    submit();

    expect(getByRole("alert")).toHaveTextContent(
      "Choisis un nom pour continuer",
    );
    expect(sentPlayer()).toBeUndefined();
  });

  it("joins with the name and the chosen avatar", () => {
    const { type, submit, getByRole, onJoin } = setup();
    type(" James ");
    const radio = within(getByRole("group", { name: "Avatar" })).getAllByRole(
      "radio",
    )[2];
    fireEvent.click(radio);

    submit();

    expect(sentPlayer()).toEqual({
      name: "James",
      avatar: radio.value,
      teamUuid: "",
    });
    expect(onJoin).toHaveBeenCalledWith(answers.join);
  });

  it("asks for another avatar when the chosen one is taken meanwhile", () => {
    const { getByRole, getAllByRole, submit, type } = setup();
    const chosen = getAllByRole("radio", { name: /^Avatar/ })[0].value;
    const onTaken = mockSocket.on.mock.calls.findLast(
      ([event]) => event === "takenAvatarsUpdate",
    )[1];

    act(() => onTaken([bob.avatar, chosen]));

    expect(getByRole("alert")).toHaveTextContent("vient d'être pris");
    const radios = getAllByRole("radio", { name: /^Avatar/ });
    expect(radios.map((radio) => radio.value)).not.toContain(chosen);
    radios.forEach((radio) => expect(radio).not.toBeChecked());

    type("Jane");
    submit();
    expect(sentPlayer()).toBeUndefined();
  });

  it("asks for another avatar when the server refuses the chosen one", () => {
    mockSocket.emit = mockEmit({
      join: { error: "avatarTaken", takenAvatars: [bob.avatar] },
    });
    const { type, submit, getByRole, onJoin } = setup();
    type("Jane");

    submit();

    expect(getByRole("alert")).toHaveTextContent("vient d'être pris");
    expect(onJoin).not.toHaveBeenCalled();
  });

  it("tells when every avatar is taken", () => {
    mockSocket.emit = mockEmit({
      joinWaitingRoom: { challengers: [bob], takenAvatars: AVATAR_IDS },
    });
    const { getByRole, queryByRole } = setup();

    expect(getByRole("alert")).toHaveTextContent("Tous les avatars sont pris");
    expect(queryByRole("button", { name: "Ajouter un avatar" })).toBeNull();
  });

  it("disables the team option when no player is registered", () => {
    mockSocket.emit = mockEmit({
      joinWaitingRoom: { challengers: [], takenAvatars: [] },
    });
    const { getByLabelText } = setup();

    expect(getByLabelText("Jouer en solo")).toBeChecked();
    expect(getByLabelText("Rejoindre une équipe")).toBeDisabled();
  });

  it("joins a team without a name nor an avatar", () => {
    const { getByLabelText, queryByTestId, submit } = setup();

    fireEvent.click(getByLabelText("Rejoindre une équipe"));
    expect(queryByTestId("player-name-input")).not.toBeInTheDocument();

    submit();
    expect(sentPlayer()).toBeUndefined();

    fireEvent.change(getByLabelText("Équipe"), {
      target: { value: bob.uuid },
    });
    submit();

    expect(sentPlayer()).toEqual({
      name: "",
      avatar: undefined,
      teamUuid: bob.uuid,
    });
  });

  it("lists the players who already joined", () => {
    const { getByText } = setup();

    expect(getByText("bob", { selector: "li span" })).toBeInTheDocument();
  });

  it("sends the player away when the session is gone by the time they join", () => {
    mockSocket.emit = mockEmit({ join: { error: "sessionNotFound" } });
    const { type, submit, onSessionUnavailable, onJoin } = setup();
    type("James");

    submit();

    expect(onSessionUnavailable).toHaveBeenCalledWith("lost");
    expect(onJoin).not.toHaveBeenCalled();
  });
});
