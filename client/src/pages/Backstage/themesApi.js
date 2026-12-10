// The backstage's themes API (#143), served from the same origin as
// /api/auth so the session cookie goes with every request.
const BASE = "/api/backstage";

async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(`${BASE}/${path}`, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  // Where nothing proxies /api/backstage, the web server may answer with the
  // app's own page.
  const payload = response.headers
    .get("Content-Type")
    ?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok || payload === null) {
    throw new Error(payload?.error || "The backstage is unavailable right now");
  }

  return payload;
}

const themesApi = {
  list: () => request("themes"),
  get: (id) => request(`themes/${id}`),
  create: (theme) => request("themes", { method: "POST", body: theme }),
  update: (id, changes) =>
    request(`themes/${id}`, { method: "PATCH", body: changes }),
  remove: (id) => request(`themes/${id}`, { method: "DELETE" }),
  addTrack: (id, track) =>
    request(`themes/${id}/tracks`, { method: "POST", body: track }),
  updateTrack: (id, trackId, changes) =>
    request(`themes/${id}/tracks/${trackId}`, {
      method: "PATCH",
      body: changes,
    }),
  removeTrack: (id, trackId) =>
    request(`themes/${id}/tracks/${trackId}`, { method: "DELETE" }),
  searchMusic: (term) =>
    request(`music-search?${new URLSearchParams({ q: term })}`),
};

export { themesApi };
