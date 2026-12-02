import React from "react";

import "@pages/Privacy/Privacy.css";

const CONTACT_EMAIL = "contact@c-koi.fr";
const LAST_UPDATED = "2026-12-01";

const Privacy = () => (
  <article className="Privacy">
    <h1>Privacy policy</h1>
    <p>
      Blind test is a music quiz game with a small administration area, the
      backstage. It is a personal project run by Laurent Janet. Last updated{" "}
      <time dateTime={LAST_UPDATED}>1 December 2026</time>.
    </p>

    <section aria-labelledby="privacy-playing">
      <h2 id="privacy-playing">Playing</h2>
      <p>Playing needs no account on Blind test.</p>
      <ul>
        <li>
          The name, color, answers and scores you give while playing are held in
          the server's memory for the length of the game. They are not written
          to a database and are gone when the game ends or the server restarts.
        </li>
        <li>
          Your browser keeps the game's settings and your player in session
          storage, until you close the tab.
        </li>
        <li>
          Tracks are played from your own Spotify or Apple Music account, which
          you sign in to with them. The access they give is kept in your
          browser's session storage. The server relays the exchange with Spotify
          and does not store it.
        </li>
        <li>
          At the end of a game, a GIF is searched for on Giphy ("winner" or
          "loser"). Your browser asks Giphy directly, so Giphy receives your IP
          address.
        </li>
      </ul>
    </section>

    <section aria-labelledby="privacy-backstage">
      <h2 id="privacy-backstage">Backstage accounts</h2>
      <p>
        The backstage is for administrators. If you sign in there, an account is
        created with:
      </p>
      <ul>
        <li>
          your e-mail address, your name and, if given, your picture's URL;
        </li>
        <li>your role, and the date the account was created;</li>
        <li>
          when you use Google or Apple, their identifier for you and the tokens
          they return when you sign in;
        </li>
        <li>
          when you add a passkey, its public key and identifier. The private key
          never leaves your device;
        </li>
        <li>
          each session: a token, its expiry, your IP address and your browser's
          identification.
        </li>
      </ul>
      <p>
        An e-mailed sign-in link works once and expires after 5 minutes; only a
        fingerprint of it is kept. These data are used to sign you in, to know
        what you are allowed to do and to protect the sign-in from abuse. They
        are not used for anything else.
      </p>
      <p>
        Signing in sets a session cookie, which is needed to stay signed in.
        There are no advertising or tracking cookies, and no analytics.
      </p>
    </section>

    <section aria-labelledby="privacy-google">
      <h2 id="privacy-google">Google and Apple sign-in</h2>
      <p>
        From Google, Blind test asks only for your e-mail address, name and
        picture, to create your account and recognise you. From Apple, it asks
        for your name and e-mail address, which may be Apple's private relay
        address. This information is never sold, never used for advertising and
        never shared with anyone else.
      </p>
      <p>
        Blind test's use and transfer of information received from Google APIs
        adheres to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>
      <p>
        You can withdraw the access at any time from your{" "}
        <a href="https://myaccount.google.com/permissions">Google account</a> or
        from your Apple account, under Sign in with Apple.
      </p>
    </section>

    <section aria-labelledby="privacy-shared">
      <h2 id="privacy-shared">Who receives data</h2>
      <ul>
        <li>
          <a href="https://resend.com/legal/privacy-policy">Resend</a>, to send
          the sign-in e-mails: it receives your address and the link.
        </li>
        <li>Spotify, Apple Music and Giphy, as described above.</li>
        <li>
          The web server records the IP address and the pages requested, for
          security and troubleshooting.
        </li>
      </ul>
      <p>Nothing is sold, and nothing is shared for advertising.</p>
    </section>

    <section aria-labelledby="privacy-rights">
      <h2 id="privacy-rights">Keeping, access and deletion</h2>
      <p>
        A backstage account is kept until you ask for its deletion. Sessions
        expire on their own. You can ask what is held about you, ask for a
        correction, or ask for the account to be deleted, which also deletes its
        linked sign-in methods, passkeys and sessions. Write to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
      <p>
        If you are in the European Union, you can also complain to your data
        protection authority.
      </p>
    </section>

    <section aria-labelledby="privacy-changes">
      <h2 id="privacy-changes">Changes</h2>
      <p>
        This page is updated when what Blind test does with data changes, and
        the date above with it.
      </p>
    </section>
  </article>
);

export { Privacy };
