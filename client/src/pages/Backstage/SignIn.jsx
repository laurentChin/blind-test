import React, { useId, useState } from "react";

import { useToast } from "@components/Toast/Toast";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { authClient } from "@pages/Backstage/authClient";

const SignIn = () => {
  const showToast = useToast();
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const sending = useAsyncAction();
  const callbackURL = `${window.location.origin}/backstage`;
  // Set by the server when the link in the e-mail was expired or already used.
  const linkError = new URLSearchParams(window.location.search).has("error");

  const report = (error) =>
    showToast(error.message || "Sign-in failed", { persistent: true });

  const sendLink = (event) => {
    event.preventDefault();
    setSentTo("");

    sending.run(async () => {
      const { error } = await authClient.signIn.magicLink({
        email,
        callbackURL,
        errorCallbackURL: callbackURL,
      });

      if (error) {
        report(error);
      } else {
        setSentTo(email);
      }
    });
  };

  const signInWithPasskey = async () => {
    const result = await authClient.signIn.passkey();

    if (result?.error) {
      report(result.error);
    }
  };

  const signInWith = async (provider) => {
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL,
    });

    if (error) {
      report(error);
    }
  };

  return (
    <section
      className="Backstage-signin panel"
      aria-labelledby={`${emailId}-h`}
    >
      <h2 id={`${emailId}-h`}>Sign in</h2>
      {linkError && (
        <p role="alert">
          That sign-in link is no longer valid, ask for another.
        </p>
      )}
      <button
        type="button"
        className="btn btn-accent"
        onClick={signInWithPasskey}
      >
        Use a passkey
      </button>
      <button
        type="button"
        className="btn"
        onClick={() => signInWith("google")}
      >
        Continue with Google
      </button>
      <button type="button" className="btn" onClick={() => signInWith("apple")}>
        Continue with Apple
      </button>
      <span className="panel-separator">or</span>
      <form onSubmit={sendLink}>
        <label htmlFor={emailId}>E-mail</label>
        <input
          id={emailId}
          className="field"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={({ currentTarget }) => setEmail(currentTarget.value)}
        />
        <button type="submit" className={`btn ${sending.className}`}>
          E-mail me a sign-in link
        </button>
      </form>
      <p role="status">
        {sentTo && `Check ${sentTo}: the link signs you in for 5 minutes.`}
      </p>
    </section>
  );
};

export { SignIn };
