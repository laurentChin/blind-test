import PropTypes from "prop-types";

import arcsBleuImage from "@design-system/AvatarImage/assets/arcs-bleu.webp";
import barresCyanImage from "@design-system/AvatarImage/assets/barres-cyan.webp";
import carresMagentaImage from "@design-system/AvatarImage/assets/carres-magenta.webp";
import cerclesBleuImage from "@design-system/AvatarImage/assets/cercles-bleu.webp";
import chevronsCyanImage from "@design-system/AvatarImage/assets/chevrons-cyan.webp";
import etoileBleueImage from "@design-system/AvatarImage/assets/etoile-bleue.webp";
import fleurBleueImage from "@design-system/AvatarImage/assets/fleur-bleue.webp";
import losangeOrangeImage from "@design-system/AvatarImage/assets/losange-orange.webp";
import losangeRoseImage from "@design-system/AvatarImage/assets/losange-rose.webp";
import losangeVertImage from "@design-system/AvatarImage/assets/losange-vert.webp";
import lotusRoseImage from "@design-system/AvatarImage/assets/lotus-rose.webp";
import rayuresRoseImage from "@design-system/AvatarImage/assets/rayures-rose.webp";
import soleilOrangeImage from "@design-system/AvatarImage/assets/soleil-orange.webp";
import triangleVioletImage from "@design-system/AvatarImage/assets/triangle-violet.webp";
import vaguesMagentaImage from "@design-system/AvatarImage/assets/vagues-magenta.webp";
import vaguesVertImage from "@design-system/AvatarImage/assets/vagues-vert.webp";

import "@design-system/AvatarImage/AvatarImage.css";

// One entry per `Image` variant of the Figma component set, in its order. The
// round crop is baked into the asset; the component only sizes it. The assets
// are 260px, twice the 130px of the Figma node.
const AVATARS = {
  "arcs-bleu": arcsBleuImage,
  "barres-cyan": barresCyanImage,
  "carres-magenta": carresMagentaImage,
  "cercles-bleu": cerclesBleuImage,
  "chevrons-cyan": chevronsCyanImage,
  "etoile-bleue": etoileBleueImage,
  "fleur-bleue": fleurBleueImage,
  "losange-orange": losangeOrangeImage,
  "losange-rose": losangeRoseImage,
  "losange-vert": losangeVertImage,
  "lotus-rose": lotusRoseImage,
  "rayures-rose": rayuresRoseImage,
  "soleil-orange": soleilOrangeImage,
  "triangle-violet": triangleVioletImage,
  "vagues-magenta": vaguesMagentaImage,
  "vagues-vert": vaguesVertImage,
};

// Exported so callers, stories and tests iterate over the same list the
// component accepts.
const AVATAR_IDS = Object.keys(AVATARS);

/**
 * The round picture of a participant (Figma: `Avatar/Image`), shown alone: it
 * has no state.
 *
 * It takes the size of its parent and keeps a 1:1 ratio. It has no outline:
 * avatars mostly sit on white. Where one sits on a dark surface, the parent
 * draws a white `--border-width-default` outline around it.
 *
 * The image is decorative by default — it sits beside the participant's name —
 * so pass `alt` only where it stands alone.
 */
const AvatarImage = ({ image, alt = "" }) => (
  <img
    className="avatar-image"
    data-image={image}
    src={AVATARS[image]}
    alt={alt}
  />
);

AvatarImage.propTypes = {
  image: PropTypes.oneOf(AVATAR_IDS).isRequired,
  alt: PropTypes.string,
};

export default AvatarImage;
export { AVATAR_IDS };
