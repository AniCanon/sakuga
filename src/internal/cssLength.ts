/** A length token, as pixels, on el: its computed value can still be a calc() string ("calc(4px * 2)"), which parseFloat reads as 4 */
export function cssLength(el: Element, name: string): number {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:var(' + name + ')';
  el.appendChild(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px || 0;
}
