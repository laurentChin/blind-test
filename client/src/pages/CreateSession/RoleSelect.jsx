import React from "react";
import PropTypes from "prop-types";

import CardGameSelection from "@design-system/CardGameSelection/CardGameSelection";
import ImageParticipant from "@design-system/ImageParticipant/ImageParticipant";

import "@pages/CreateSession/RoleSelect.css";

// The mockup's two roles, each the game mode it picks: the player sets up a
// game everybody plays, themselves included; the host sets up a classic game
// and doesn't play. Either way the game is configured next, and only starts
// once that configuration is validated.
const ROLES = [
  {
    mode: "everybody-plays",
    participant: "player",
    testId: "select-player-role-btn",
    title: "Joueur",
    text: "Tu joues comme les autres mais tu décides du passage au titre suivant.",
  },
  {
    mode: "classic",
    participant: "host",
    testId: "select-host-role-btn",
    title: "Animateur",
    text: "Tu ne joues pas. Tu choisis les titres et tu gères le rythme de la partie.",
  },
];

/**
 * The choice of a role (mockup: `Desktop - Choix du rôle`).
 */
const RoleSelect = ({ onSelect }) => (
  <div className="role-select-container">
    <div className="role-select">
      {ROLES.map(({ mode, participant, testId, title, text }, index) => (
        <React.Fragment key={mode}>
          {index > 0 && (
            // Between two buttons, "or" adds nothing a screen reader needs.
            <span className="role-select-separator" aria-hidden="true">
              ou
            </span>
          )}
          <CardGameSelection
            image={<ImageParticipant participant={participant} />}
            title={title}
            text={text}
            // A role is picked at once: the card is an action, not a toggle.
            selected={null}
            data-testid={testId}
            onClick={() => onSelect(mode)}
          />
        </React.Fragment>
      ))}
    </div>
  </div>
);

RoleSelect.propTypes = {
  onSelect: PropTypes.func.isRequired,
};

export { RoleSelect, ROLES };
