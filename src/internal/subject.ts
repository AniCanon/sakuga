/** The subject's point on a picture: 0 to 1 across and down. */
export interface SubjectPoint {
  /** Across, 0 at the left edge to 1 at the right. */
  x: number;
  /** Down, 0 at the top to 1 at the bottom. */
  y: number;
}

/** The point as CSS object-position, so every crop of the picture keeps it in view. */
export function focusPos(f: SubjectPoint | undefined): string | undefined {
  return f ? Math.round(f.x * 1000) / 10 + '% ' + Math.round(f.y * 1000) / 10 + '%' : undefined;
}
