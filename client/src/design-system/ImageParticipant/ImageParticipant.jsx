import PropTypes from "prop-types";

import hostImage from "@design-systems/ImageParticipant/assets/host.webp";
import playerImage from "@design-systems/ImageParticipant/assets/player.webp";

import "@design-systems/ImageParticipant/ImageParticipant.css";

// One entry per `Role` variant of the Figma component set. The round crop is
// baked into the asset, so the component only has to size it.
const PARTICIPANTS = { player: playerImage, host: hostImage };

// Exported so callers, stories and tests iterate over the same list the
// component accepts.
const PARTICIPANT_IDS = Object.keys(PARTICIPANTS);

/**
 * The illustration of a side of the game (Figma: `Image/Participant`).
 *
 * The Figma `Role` is the `participant` prop here, `role` meaning something
 * else on an element. The image is decorative by default — it sits beside a
 * text that says the same — so pass `alt` only where it stands alone.
 */
const ImageParticipant = ({ participant, alt = "" }) => (
  <img
    className="image-participant"
    data-participant={participant}
    src={PARTICIPANTS[participant]}
    alt={alt}
  />
);

ImageParticipant.propTypes = {
  participant: PropTypes.oneOf(PARTICIPANT_IDS).isRequired,
  alt: PropTypes.string,
};

export default ImageParticipant;
export { PARTICIPANT_IDS };
