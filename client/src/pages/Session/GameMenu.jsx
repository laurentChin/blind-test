import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";

import AvatarImage from "@design-system/AvatarImage/AvatarImage";
import Button from "@design-system/Button/Button";
import ConfirmButton from "@components/ConfirmButton/ConfirmButton";
import { JoinCode } from "@components/JoinCode/JoinCode";

import "@design-system/effects/motion.css";
import "@pages/Session/GameMenu.css";

// What the top bar button of the game screen opens: the ranking, the code to
// join (for the host) and the way out. A native modal dialog: Escape and a
// click on the veil close it.
const GameMenu = ({
  open,
  players,
  selfUuid,
  joinUrl,
  leaveLabel,
  confirmLeaveLabel,
  onLeave,
  onClose,
}) => {
  const dialog = useRef();

  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="game-menu"
      aria-labelledby="game-menu-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="game-menu-content">
        <h2 id="game-menu-title">Classement</h2>
        <ol className="game-menu-players">
          {players.map(({ uuid, name, avatar, score }) => (
            <li key={uuid} data-self={uuid === selfUuid || undefined}>
              <span className="game-menu-avatar">
                <AvatarImage image={avatar} />
              </span>
              <span className="game-menu-name">{name}</span>{" "}
              <span>{score}</span>
            </li>
          ))}
        </ol>
        {joinUrl && <JoinCode joinUrl={joinUrl} variant="button" />}
        <Button onClick={onClose}>Retour au jeu</Button>
        {/* A new one each time the menu opens, so it never opens on its
            confirming face. */}
        <ConfirmButton
          key={String(open)}
          label={leaveLabel}
          confirmLabel={confirmLeaveLabel}
          data-testid="leave-session-button"
          onConfirm={onLeave}
        />
      </div>
    </dialog>
  );
};

GameMenu.propTypes = {
  open: PropTypes.bool.isRequired,
  players: PropTypes.arrayOf(
    PropTypes.shape({
      uuid: PropTypes.string,
      name: PropTypes.string,
      avatar: PropTypes.string,
      score: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    }),
  ).isRequired,
  selfUuid: PropTypes.string,
  joinUrl: PropTypes.string,
  leaveLabel: PropTypes.string.isRequired,
  confirmLeaveLabel: PropTypes.string.isRequired,
  onLeave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export { GameMenu };
