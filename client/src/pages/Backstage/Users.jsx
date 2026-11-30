import React, { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";

import { useToast } from "@components/Toast/Toast";
import { useConfirmAction } from "@/hooks/useConfirmAction";
import { authClient, ROLE } from "@pages/Backstage/authClient";

const PAGE_SIZE = 50;

const PromoteButton = ({ user, onPromote }) => {
  const confirm = useConfirmAction();

  return (
    <button
      type="button"
      className="btn btn-accent"
      aria-label={`${confirm.isArmed ? "Confirm promoting" : "Promote"} ${
        user.email
      }`}
      onClick={() => confirm.run(() => onPromote(user))}
    >
      {confirm.isArmed ? "Confirm?" : "Promote"}
    </button>
  );
};

const userShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  email: PropTypes.string.isRequired,
});

PromoteButton.propTypes = {
  user: userShape.isRequired,
  onPromote: PropTypes.func.isRequired,
};

const Users = () => {
  const showToast = useToast();
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await authClient.admin.listUsers({
      query: { limit: PAGE_SIZE, offset, sortBy: "createdAt" },
    });

    if (error) {
      showToast(error.message || "Could not list the users", {
        persistent: true,
      });
    } else {
      setPage(data);
    }
  }, [offset, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const promote = async (user) => {
    const { error } = await authClient.admin.setRole({
      userId: user.id,
      role: ROLE.ADMINISTRATOR,
    });

    if (error) {
      showToast(error.message || "Promotion failed", { persistent: true });
      return;
    }

    showToast(`${user.email} is now an administrator`);
    await load();
  };

  if (!page) {
    return <p role="status">Loading users…</p>;
  }

  return (
    <section className="Backstage-users">
      <table>
        <caption>Users ({page.total})</caption>
        <thead>
          <tr>
            <th scope="col">E-mail</th>
            <th scope="col">Role</th>
            <th scope="col">Created</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {page.users.map((user) => (
            <tr key={user.id}>
              <th scope="row">{user.email}</th>
              <td>{user.role}</td>
              <td>
                <time dateTime={new Date(user.createdAt).toISOString()}>
                  {new Date(user.createdAt).toLocaleDateString()}
                </time>
              </td>
              <td>
                {user.role !== ROLE.ADMINISTRATOR && (
                  <PromoteButton user={user} onPromote={promote} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {page.total > PAGE_SIZE && (
        <nav className="Backstage-pages" aria-label="Pages of users">
          <button
            type="button"
            className="btn"
            disabled={offset === 0}
            onClick={() => setOffset(offset - PAGE_SIZE)}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn"
            disabled={offset + PAGE_SIZE >= page.total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
};

export { Users };
