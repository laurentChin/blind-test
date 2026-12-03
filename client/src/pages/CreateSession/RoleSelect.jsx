import React from "react";
import PropTypes from "prop-types";

import "@pages/CreateSession/RoleSelect.css";

// The mockup's two roles, each the game mode it picks: the player sets up a
// game everybody plays, themselves included; the host sets up a classic game
// and doesn't play. Either way the game is configured next, and only starts
// once that configuration is validated.
const ROLES = [
  {
    mode: "everybody-plays",
    testId: "select-player-role-btn",
    title: "Joueur",
    text: "Tu joues comme les autres mais tu décides du passage au titre suivant.",
  },
  {
    mode: "classic",
    testId: "select-host-role-btn",
    title: "Animateur",
    text: "Tu ne joues pas. Tu choisis les titres et tu gères le rythme de la partie.",
  },
];

/**
 * The choice of a role (mockup: `Desktop - Choix du rôle`).
 *
 * A stopgap: the cards are drawn here from what the design system has today,
 * and give way to `CardGameSelection` and its participant images once that
 * component lands (#130).
 */
const RoleSelect = ({ onSelect }) => (
  <div className="role-select">
    {ROLES.map(({ mode, testId, title, text }, index) => (
      <React.Fragment key={mode}>
        {index > 0 && (
          // Between two buttons, "or" adds nothing a screen reader needs.
          <span className="role-select-separator" aria-hidden="true">
            ou
          </span>
        )}
        <button
          type="button"
          className="role-card"
          data-testid={testId}
          onClick={() => onSelect(mode)}
        >
          <span className="role-card-title">{title}</span>
          <span className="role-card-text">{text}</span>
        </button>
      </React.Fragment>
    ))}
  </div>
);

RoleSelect.propTypes = {
  onSelect: PropTypes.func.isRequired,
};

export { RoleSelect, ROLES };
