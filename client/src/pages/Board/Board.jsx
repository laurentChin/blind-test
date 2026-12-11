import React, { useEffect, useRef, useState } from "react";

import io from "socket.io-client";
import { useNavigate, useParams } from "react-router-dom";
import { getGif } from "@helpers/Giphy";
import { ChallengerList } from "@components/ChallengerList/ChallengerList";
import { JoinCode } from "@components/JoinCode/JoinCode";
import { useToast } from "@components/Toast/Toast";

import AvatarImage from "@design-system/AvatarImage/AvatarImage";

import "@pages/Board/Board.css";

let socket = io(process.env.REACT_APP_SOCKET_URI);

let challengersUpdateHandler = () => {};
let challengerReleaseHandler = () => {};
let lockChallengeHandler = () => {};
let challengeResultHandler = () => {};
let startNewChallengeHandler = () => {};

socket.on("challengersUpdate", (msg) => challengersUpdateHandler(msg));

socket.on("challengerRelease", (msg) => challengerReleaseHandler(msg));

socket.on("lockChallenge", (msg) => lockChallengeHandler(msg));

socket.on("challengeResult", (msg) => challengeResultHandler(msg));

socket.on("startNewChallenge", (msg) => startNewChallengeHandler(msg));

const Board = () => {
  const { uuid } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const [challengers, setChallengers] = useState([]);
  const [challengerUuid, setChallengerUuid] = useState("");
  const [track, setTrack] = useState();
  const [score, setScore] = useState();
  const [gif, setGif] = useState();

  const resultDialog = useRef();
  const joinUrl = `${process.env.REACT_APP_URL}/session/${uuid}`;

  useEffect(() => {
    socket.emit(
      "joinAfterRefresh",
      {
        sessionUuid: uuid,
      },
      (response) => {
        if (response.error) return;

        setChallengers(response.challengers);
      }
    );
  }, [uuid]);

  // Nothing left to display once the session is closed. Unsubscribed on
  // unmount (unlike the module-level listeners above): the socket outlives
  // this page, and a stale listener would send the user home from wherever
  // they navigated to next.
  useEffect(() => {
    const onSessionClosed = () => {
      showToast("The session has been closed.");
      navigate("/", { replace: true });
    };

    socket.on("sessionClosedByMaster", onSessionClosed);

    return () => socket.off("sessionClosedByMaster", onSessionClosed);
  }, [navigate, showToast]);

  useEffect(() => {
    if (score !== undefined) {
      getGif(score > 0).then((gifData) => {
        setGif(gifData);
      });
    }
  }, [score, track]);

  // One dialog covers both moments of a challenge: it opens to announce
  // who buzzed in (name + color), then — once the master validates the
  // answer — its content swaps to the result gif instead of closing and
  // reopening a separate dialog.
  useEffect(() => {
    // Stays open across the whole challenge, from the buzz-in through to
    // the gif being ready, rather than closing and reopening in whatever
    // gap there might be between the challenger being released and the gif
    // finishing its (async) load.
    if (challengerUuid || score !== undefined) {
      resultDialog.current?.showModal();
    } else {
      resultDialog.current?.close();
    }
  }, [challengerUuid, score]);

  const currentChallenger = challengers.find(
    (challenger) => challenger.uuid === challengerUuid
  );

  challengersUpdateHandler = setChallengers;

  // A new buzz-in can arrive before the master advances to the next track
  // (challengerRelease re-enables the buzzer for everyone right after
  // setScore, well ahead of startNewChallenge) — so a fresh lock also has to
  // clear out the previous round's result, or the dialog stays stuck
  // showing the old gif instead of announcing who just took it.
  lockChallengeHandler = (uuid) => {
    setChallengerUuid(uuid);
    setTrack(undefined);
    setGif(undefined);
    setScore(undefined);
  };

  challengerReleaseHandler = (msg) => {
    setChallengerUuid("");
    setChallengers(msg);
  };

  challengeResultHandler = (msg) => {
    if (msg.score > 0) {
      setTrack(msg.track);
    } else {
      setTrack(undefined);
    }

    setScore(msg.score);
  };

  startNewChallengeHandler = () => {
    setTrack(undefined);
    setGif(undefined);
    setScore(undefined);
  };

  return (
    <div className="Board">
      <h1 className="visually-hidden">Board</h1>
      <div className="Board-layout">
        <ChallengerList
          challengers={challengers}
          challengerUuid={challengerUuid}
          showActiveChallenger={false}
        />
        <div className="join-info">
          <JoinCode joinUrl={joinUrl} />
        </div>
      </div>
      <dialog
        ref={resultDialog}
        className="result-dialog"
        onClick={(event) => {
          if (event.target === resultDialog.current) {
            resultDialog.current.close();
          }
        }}
      >
        {gif !== undefined && score !== undefined ? (
          <div className="result-content">
            <img
              className="gif-big"
              src={gif.images.original.url}
              alt=""
              width={600 * gif.ratio}
              height={600}
            />
            {track !== undefined && (
              <article className="track">
                <span className="current-song">{track.name}</span>
                <span className="current-song">{track.artists}</span>
              </article>
            )}
          </div>
        ) : (
          currentChallenger && (
            <p className="active-challenger-big">
              <span className="player-avatar">
                <AvatarImage image={currentChallenger.avatar} />
              </span>
              {currentChallenger.name}
            </p>
          )
        )}
      </dialog>
    </div>
  );
};

export { Board };
