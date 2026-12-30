// A player's rank, as written in French: "1er", "2e", "3e"…
const ordinal = (rank) => (rank === 1 ? "1er" : `${rank}e`);

export default ordinal;
