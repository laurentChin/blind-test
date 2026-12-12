// The geometry of the record, in the coordinates of its Figma drawing: a
// 317 × 319 box around a disc of radius 136, the rest being room for its halo.
const CX = 158.469;
const CY = 160.398;
const R = 136;

// The sector stops 1px short of the edge of the record. At the same radius, its
// smoothed edge would blend white into the halo and the background, a jagged
// light rim around the record.
const SECTOR_R = R - 1;

// A wedge from noon, clockwise, over `progress` (0 to 1) of the record. A single
// arc cannot draw a full turn, so that one takes two halves.
const sectorPath = (progress) => {
  if (progress >= 1) {
    return `M ${CX} ${CY - SECTOR_R} A ${SECTOR_R} ${SECTOR_R} 0 1 1 ${CX} ${CY + SECTOR_R} A ${SECTOR_R} ${SECTOR_R} 0 1 1 ${CX} ${CY - SECTOR_R} Z`;
  }

  const angle = progress * 2 * Math.PI;
  const x = Number((CX + SECTOR_R * Math.sin(angle)).toFixed(3));
  const y = Number((CY - SECTOR_R * Math.cos(angle)).toFixed(3));

  return `M ${CX} ${CY} L ${CX} ${CY - SECTOR_R} A ${SECTOR_R} ${SECTOR_R} 0 ${progress > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
};

export { CX, CY, R, sectorPath };
