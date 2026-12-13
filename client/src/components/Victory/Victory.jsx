import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

import playConfetti from "@components/Victory/confetti";
import playApplause from "@helpers/applause";

import "@components/Victory/Victory.css";

const VICTORY_DURATION = 2800;

// The word depends on the answer: everything found, or the title or the artist.
const WORDS = {
  full: ["Génial !", "Incroyable !", "Trop fort !", "Énorme !", "Waouh !"],
  partial: ["Pas mal !", "Bien joué !"],
};

const COLOR_PROPERTIES = [1, 2, 3, 4].map((n) => `--victory-color-${n}`);

/**
 * The celebration of a correct answer, over the game screen: a word growing in
 * one movement, the points won, the dots of the backdrop lighting up, and
 * applause. Calls `onDone` once it is over.
 */
const Victory = ({ points, isFull, onDone }) => {
  const canvas = useRef();
  const [word] = useState(() => {
    const list = isFull ? WORDS.full : WORDS.partial;
    return list[Math.floor(Math.random() * list.length)];
  });
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const styles = window.getComputedStyle(canvas.current);
    const stop = playConfetti(canvas.current, {
      duration: VICTORY_DURATION,
      colors: COLOR_PROPERTIES.map(
        (property) => styles.getPropertyValue(property).trim() || "white",
      ),
      still: !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    });
    playApplause();
    const end = setTimeout(() => onDoneRef.current(), VICTORY_DURATION);

    return () => {
      stop();
      clearTimeout(end);
    };
  }, []);

  return (
    <div className="victory" role="status" data-testid="victory">
      <canvas className="victory-confetti" ref={canvas} aria-hidden="true" />
      <p className="victory-word">
        <span>{word}</span>
      </p>
      <p className="victory-points">
        + {points.toLocaleString("fr-FR")} point{points >= 2 ? "s" : ""}
      </p>
    </div>
  );
};

Victory.propTypes = {
  points: PropTypes.number.isRequired,
  isFull: PropTypes.bool.isRequired,
  onDone: PropTypes.func.isRequired,
};

export default Victory;
export { VICTORY_DURATION };
