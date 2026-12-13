/** One part shown in a state, for a drawing. */
export type InspectorBoard = 'hover' | 'focus' | 'drag';

/** The class that draws a part in the state a board shows it in */
export const boardClass = (board: InspectorBoard | undefined) => board && `is-${board}`;
