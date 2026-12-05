/* The page's mentions in Mention's colours, and the names the cast doesn't have, marked: one highlight each, shared by every editor
   on the page, page or plain, so one never unsets another's. Null where the browser draws no highlights. */
let shared: { cast: Highlight; place: Highlight; unknown: Highlight } | null = null;

export function mentionMarks() {
  const css = (globalThis as { CSS?: { highlights?: Map<string, Highlight> } }).CSS;
  if (typeof Highlight === 'undefined' || !css?.highlights) return null;
  shared = shared || { cast: new Highlight(), place: new Highlight(), unknown: new Highlight() };
  css.highlights.set('sk-sp-cast', shared.cast);
  css.highlights.set('sk-sp-place', shared.place);
  css.highlights.set('sk-sp-unknown', shared.unknown);
  return shared;
}
