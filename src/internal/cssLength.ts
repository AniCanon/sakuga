/** A length token, as pixels, on el: its computed value can still be a calc() string ("calc(4px * 2)"), which parseFloat reads as 4 */
/* `layout`: before any transform, to compare with `offsetHeight` and the like, not with a box on the screen */
export function cssLength(el: Element, name: string, layout?: boolean): number {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:var(' + name + ')';
  el.appendChild(probe);
  const px = layout ? probe.offsetWidth : probe.getBoundingClientRect().width;
  probe.remove();
  return px || 0;
}
