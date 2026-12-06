import React from "react";
import PropTypes from "prop-types";
import { NavLink, Route, Routes } from "react-router-dom";

import { useToast } from "@components/Toast/Toast";
import { authClient, ROLE } from "@pages/Backstage/authClient";
import { SignIn } from "@pages/Backstage/SignIn";
import { Users } from "@pages/Backstage/Users";
import { Themes } from "@pages/Backstage/Themes";
import { Theme } from "@pages/Backstage/Theme";

import "@pages/Backstage/Backstage.css";

const Account = ({ user }) => {
  const showToast = useToast();

  const addPasskey = async () => {
    const result = await authClient.passkey.addPasskey();

    showToast(result?.error ? result.error.message : "Passkey added");
  };

  return (
    <header className="Backstage-account">
      <p>
        Signed in as <strong>{user.email}</strong>
      </p>
      <button type="button" className="btn" onClick={addPasskey}>
        Add a passkey
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => authClient.signOut()}
      >
        Sign out
      </button>
    </header>
  );
};

Account.propTypes = {
  user: PropTypes.shape({ email: PropTypes.string.isRequired }).isRequired,
};

// What is shown follows the session's role for comfort only: the server is
// what refuses the user list, the promotions and the themes to anyone else.
const Content = () => {
  const { data: session, isPending, error } = authClient.useSession();

  if (isPending) {
    return <p role="status">Loading…</p>;
  }

  // Where nothing proxies /api/auth to the server, the web server may answer
  // with the app's own page: a "session" with no user in it.
  if (error || (session && !session.user)) {
    return <p role="alert">The backstage is unavailable right now.</p>;
  }

  if (!session) {
    return <SignIn />;
  }

  return (
    <>
      <Account user={session.user} />
      {session.user.role === ROLE.ADMINISTRATOR ? (
        <>
          <nav className="Backstage-nav" aria-label="Backstage">
            <NavLink to="/backstage" end>
              Users
            </NavLink>
            <NavLink to="/backstage/themes">Themes</NavLink>
          </nav>
          <Routes>
            <Route index element={<Users />} />
            <Route path="themes" element={<Themes />} />
            <Route path="themes/new" element={<Theme />} />
            <Route path="themes/:id" element={<Theme />} />
          </Routes>
        </>
      ) : (
        <p role="alert">
          The backstage is reserved for administrators. Ask one of them to
          promote your account.
        </p>
      )}
    </>
  );
};

const Backstage = () => (
  <div className="Backstage">
    <h1>Backstage</h1>
    <Content />
  </div>
);

export default Backstage;
