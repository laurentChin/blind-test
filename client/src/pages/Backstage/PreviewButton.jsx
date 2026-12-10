import React from "react";
import PropTypes from "prop-types";
import { FaRegPlayCircle, FaRegPauseCircle } from "react-icons/fa";

const PreviewButton = ({ track, preview }) => {
  const status = preview.statusOf(track);
  const isPlaying = status === "playing";
  const label = `${isPlaying ? "Pause" : "Play"} ${track.title} by ${track.performers.join(", ")}`;

  return (
    <button
      type="button"
      className="btn btn-ghost Backstage-preview"
      aria-label={label}
      aria-busy={status === "loading"}
      disabled={!preview.isReady}
      title={preview.isReady ? undefined : "Connect a music source to listen"}
      onClick={() => preview.toggle(track)}
    >
      {isPlaying ? (
        <FaRegPauseCircle aria-hidden="true" />
      ) : (
        <FaRegPlayCircle aria-hidden="true" />
      )}
    </button>
  );
};

const previewShape = PropTypes.shape({
  isReady: PropTypes.bool.isRequired,
  statusOf: PropTypes.func.isRequired,
  toggle: PropTypes.func.isRequired,
});

PreviewButton.propTypes = {
  track: PropTypes.shape({
    title: PropTypes.string.isRequired,
    performers: PropTypes.arrayOf(PropTypes.string).isRequired,
    year: PropTypes.number,
  }).isRequired,
  preview: previewShape.isRequired,
};

export { PreviewButton, previewShape };
