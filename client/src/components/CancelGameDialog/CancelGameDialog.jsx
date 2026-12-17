import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";

import Button from "@design-system/Button/Button";
import Icon from "@design-system/Icon/Icon";

import "@design-system/effects/motion.css";
import "@components/CancelGameDialog/CancelGameDialog.css";

// Asked before leaving a game under way. A native modal dialog: Escape and a
// click on the veil keep the game going.
const CancelGameDialog = ({
  open,
  onConfirm,
  onClose,
  title = "Stopper la partie ?",
  description = "La partie en cours sera stoppée pour tous les joueurs.",
  confirmLabel = "Stopper la partie",
}) => {
  const dialog = useRef();

  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="cancel-game-dialog"
      aria-labelledby="cancel-game-title"
      aria-describedby="cancel-game-description"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="cancel-game-dialog-content">
        <h2 id="cancel-game-title">{title}</h2>
        <p id="cancel-game-description">{description}</p>
        {/* First, so it is the one focused as the dialog opens. */}
        <Button onClick={onClose}>Continuer la partie</Button>
        <Button
          variant="destructive"
          iconLeft={<Icon name="close" />}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
};

CancelGameDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  description: PropTypes.string,
  confirmLabel: PropTypes.string,
};

export default CancelGameDialog;
