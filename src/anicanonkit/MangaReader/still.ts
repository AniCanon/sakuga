/** Whether the viewer asked for less motion, read when it matters. */
export const stillNow = () => typeof window !== 'undefined' && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
