import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

import AvatarGrid from "@design-system/AvatarGrid/AvatarGrid";
import AvatarImage, {
  AVATAR_IDS,
} from "@design-system/AvatarImage/AvatarImage";
import AvatarSelectable from "@design-system/AvatarSelectable/AvatarSelectable";
import Button from "@design-system/Button/Button";
import FormField from "@design-system/FormField/FormField";
import Icon from "@design-system/Icon/Icon";

import "@components/NameAndAvatar/NameAndAvatar.css";

const INITIAL_AVATARS = 10;

// A different order on each visit, so that players don't all see (and pick)
// the same first avatars.
const shuffle = (list) => {
  const shuffled = [...list];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
};

// The grid of the screen: 10 avatars at first, then "+" brings one more and
// selects it. Mounted once the avatars already taken are known.
const AvatarPicker = ({ value, onChange, takenAvatars }) => {
  const [order] = useState(() => shuffle(AVATAR_IDS));
  const [revealed, setRevealed] = useState(() =>
    [
      ...new Set([
        ...(value ? [value] : []),
        ...order.filter((id) => !takenAvatars.includes(id)),
      ]),
    ].slice(0, INITIAL_AVATARS),
  );
  const [added, setAdded] = useState(null);
  const gridRef = useRef(null);

  const available = revealed.filter((id) => !takenAvatars.includes(id));
  const next = order.find(
    (id) => !revealed.includes(id) && !takenAvatars.includes(id),
  );

  // `undefined` is "never chosen": the first avatar is chosen for the player.
  // `null` is "lost to someone else": the player chooses again.
  useEffect(() => {
    if (value === undefined && available.length > 0) onChange(available[0]);
  }, [value, available, onChange]);

  useEffect(() => {
    if (!added) return;
    gridRef.current
      ?.querySelector(`input[value="${added}"]`)
      ?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [added]);

  const addAvatar = () => {
    setRevealed((current) => [...current, next]);
    setAdded(next);
    onChange(next);
  };

  return (
    <div ref={gridRef}>
      <AvatarGrid
        label="Avatar"
        addLabel="Ajouter un avatar"
        onAdd={next ? addAvatar : undefined}
      >
        {available.map((id, index) => (
          <AvatarSelectable
            key={id}
            image={id}
            label={`Avatar ${index + 1}`}
            name="avatar"
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
            data-added={id === added || undefined}
          />
        ))}
      </AvatarGrid>
    </div>
  );
};

AvatarPicker.propTypes = {
  value: PropTypes.oneOf(AVATAR_IDS),
  onChange: PropTypes.func.isRequired,
  takenAvatars: PropTypes.arrayOf(PropTypes.string).isRequired,
};

/**
 * The screen where a participant chooses a name and an avatar, before creating
 * a game or joining one.
 *
 * `takenAvatars` is `null` until it is known, and the grid waits for it.
 * `extra` is shown under the name, on the dark background. With `children`,
 * they replace the avatar card and the name (joining a team needs neither).
 */
const NameAndAvatar = ({
  name,
  onNameChange,
  nameError,
  avatar,
  onAvatarChange,
  takenAvatars = [],
  message,
  onDismissMessage,
  submitLabel,
  submitTestId,
  onSubmit,
  header,
  extra,
  children,
}) => (
  <form
    className="name-and-avatar"
    noValidate
    onSubmit={(event) => {
      event.preventDefault();
      onSubmit();
    }}
  >
    <div className="name-and-avatar-intro">
      {header}
      <h1 className="name-and-avatar-title">
        {children ? "Rejoins une équipe" : "Choisis un nom et un avatar"}
      </h1>
      {!children && (
        <div className="name-and-avatar-identity">
          <span className="name-and-avatar-preview" aria-hidden="true">
            {avatar ? <AvatarImage key={avatar} image={avatar} /> : "?"}
          </span>
          <FormField
            className="name-and-avatar-name"
            label="Nom"
            name="name"
            maxLength={20}
            autoComplete="off"
            value={name}
            error={nameError}
            data-testid="player-name-input"
            onChange={({ currentTarget }) => onNameChange(currentTarget.value)}
          />
        </div>
      )}
      {extra}
    </div>

    <div className="name-and-avatar-card">
      {children ?? (
        <>
          <h2 className="name-and-avatar-heading">Avatar</h2>
          {message && (
            <div className="name-and-avatar-message" role="alert">
              <Icon name="warning" size="20" />
              <p>{message}</p>
              <button
                type="button"
                aria-label="Fermer le message"
                onClick={onDismissMessage}
              >
                <Icon name="close" size="20" />
              </button>
            </div>
          )}
          {takenAvatars && (
            <AvatarPicker
              value={avatar}
              onChange={onAvatarChange}
              takenAvatars={takenAvatars}
            />
          )}
        </>
      )}
    </div>

    <div className="name-and-avatar-footer">
      <Button type="submit" data-testid={submitTestId}>
        {submitLabel}
      </Button>
    </div>
  </form>
);

NameAndAvatar.propTypes = {
  name: PropTypes.string.isRequired,
  onNameChange: PropTypes.func.isRequired,
  nameError: PropTypes.string,
  avatar: PropTypes.oneOf(AVATAR_IDS),
  onAvatarChange: PropTypes.func.isRequired,
  takenAvatars: PropTypes.arrayOf(PropTypes.string),
  message: PropTypes.string,
  onDismissMessage: PropTypes.func,
  submitLabel: PropTypes.string.isRequired,
  submitTestId: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  header: PropTypes.node,
  extra: PropTypes.node,
  children: PropTypes.node,
};

export { NameAndAvatar };
