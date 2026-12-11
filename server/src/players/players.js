import { v4 } from "uuid";

export function resolvePlayerUuid(player) {
  return player.teamUuid !== "" ? player.teamUuid : v4();
}

// Avatars are the client's images; the server only needs them to be unique within
// a session, and shaped like an image name.
const AVATAR_PATTERN = /^[a-z]+(-[a-z]+)*$/;

export function takenAvatars(session) {
  return Array.from(session.challengers.values(), ({ avatar }) => avatar);
}

// Attempts to claim `player`'s chosen avatar and register them as a challenger.
// Returns null if the avatar is missing or already taken, or the newly created
// challenger otherwise.
export function registerChallenger(session, playerUuid, player) {
  const { name, avatar } = player;
  if (
    !AVATAR_PATTERN.test(avatar ?? "") ||
    takenAvatars(session).includes(avatar)
  ) {
    return null;
  }

  const challenger = { name, avatar, teamUuid: "", score: 0, uuid: playerUuid };
  session.challengers.set(playerUuid, challenger);

  return challenger;
}

export function removeChallenger(session, playerUuid) {
  const challenger = session.challengers.get(playerUuid);
  if (!challenger) return null;

  session.challengers.delete(playerUuid);

  return challenger;
}

export function resolveJoinedPlayerAvatar(session, player) {
  return player.teamUuid !== ""
    ? session.challengers.get(player.teamUuid)?.avatar
    : player.avatar;
}
