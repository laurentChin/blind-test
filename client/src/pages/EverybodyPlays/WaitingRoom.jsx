import React from "react";
import PropTypes from "prop-types";

import { QrCode } from "@components/QrCode/QrCode";
import { SetupStep } from "@components/SetupStep/SetupStep";
import { useToast } from "@components/Toast/Toast";
import AvatarImage from "@design-system/AvatarImage/AvatarImage";
import Button from "@design-system/Button/Button";
import Icon from "@design-system/Icon/Icon";
import ImageTheme, {
  illustrationOf,
} from "@design-system/ImageTheme/ImageTheme";

import "@design-system/effects/motion.css";
import "@pages/EverybodyPlays/WaitingRoom.css";

/**
 * Where the host invites players before the game: the QR code, the link to
 * share and who is ready.
 */
const WaitingRoom = ({
  joinUrl,
  theme,
  totalTracks,
  players,
  selfUuid,
  error,
  busy,
  onStart,
}) => {
  const showToast = useToast();
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "C-KOI", url: joinUrl });
        return;
      }

      await navigator.clipboard.writeText(joinUrl);
      showToast("Lien copié.");
    } catch (shareError) {
      // Closing the share sheet is not a failure.
      if (shareError.name !== "AbortError") showToast(joinUrl);
    }
  };

  return (
    <SetupStep
      className="waiting-room"
      submitLabel="C’est partiiii"
      submitTestId="start-session-btn"
      busy={busy}
      error={error}
      onSubmit={onStart}
    >
      <div className="waiting-room-content">
        <header className="waiting-room-header">
          <h1 className="setup-step-title">Inviter des joueurs</h1>
          <p>
            Thème&nbsp;: {theme.name} - {totalTracks}&nbsp;
            {totalTracks > 1 ? "titres" : "titre"}
          </p>
        </header>
        <div className="waiting-room-columns">
          <div className="waiting-room-invite">
            <div className="waiting-room-codes">
              <ImageTheme
                theme={illustrationOf(theme.illustration)}
                size="180"
              />
              <div className="waiting-room-qr">
                <QrCode value={joinUrl} />
              </div>
            </div>
            <Button
              variant="secondary"
              size="medium"
              iconLeft={<Icon name="share" />}
              onClick={share}
            >
              Partager le lien
            </Button>
          </div>
          <section className="waiting-room-players">
            <h2 id="waiting-room-players">Prêts à jouer ({players.length})</h2>
            <ul aria-labelledby="waiting-room-players">
              {players.map(({ uuid, name, avatar }) => (
                <li key={uuid}>
                  <AvatarImage image={avatar} />
                  <span>
                    {name}
                    {uuid === selfUuid && " (toi)"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </SetupStep>
  );
};

WaitingRoom.propTypes = {
  joinUrl: PropTypes.string.isRequired,
  theme: PropTypes.shape({
    name: PropTypes.string,
    illustration: PropTypes.string,
  }).isRequired,
  totalTracks: PropTypes.number.isRequired,
  players: PropTypes.arrayOf(
    PropTypes.shape({
      uuid: PropTypes.string.isRequired,
      name: PropTypes.string,
      avatar: PropTypes.string,
    }),
  ).isRequired,
  selfUuid: PropTypes.string,
  error: PropTypes.string,
  busy: PropTypes.bool,
  onStart: PropTypes.func.isRequired,
};

export { WaitingRoom };
