// "0,5 point", "1 point", "2 points": French only takes the plural from two.
const formatPoints = (points) =>
  `${points.toLocaleString("fr-FR")} point${points >= 2 ? "s" : ""}`;

export default formatPoints;
