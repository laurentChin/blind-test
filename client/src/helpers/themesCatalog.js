// The public side of the themes managed in the backstage, read from the game
// server like the music providers' tokens.
async function request(path) {
  const response = await fetch(`${process.env.REACT_APP_SOCKET_URI}${path}`);

  if (!response.ok) {
    throw new Error(`themes request failed (${response.status})`);
  }

  return response.json();
}

const listThemes = () => request("/themes");
const getTheme = (id) => request(`/themes/${id}`);

export { listThemes, getTheme };
