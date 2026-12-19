import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cssLength } from '../../internal/cssLength';
import { cx } from '../../internal/cx';
import { useFocusScope } from '../../internal/focus';
import { follow, lift } from '../../internal/lift';
import { usePresence } from '../../internal/presence';
import { slots } from '../../internal/slots';
import { useWords } from '../../internal/words';
import { IconButton } from '../IconButton/IconButton';
import '../../base.css';
import '../Popover/Popover.css';
import './Inspector.css';

export interface InspectorPickerProps {
  /** Names it, in its title bar. */
  title: string;
  /** false plays its exit, then it unmounts. Default true. */
  open?: boolean;
  /** Runs on Escape, Close and a press outside; focus goes back to its row. */
  onClose?: () => void;
  /** 232 px in place of 352. */
  narrow?: boolean;
  /** No title bar: the … menu. */
  bare?: boolean;
  /** The options. slot="actions" sits in the title bar, slot="foot" at the end. */
  children?: ReactNode;
}

/**
 * A choice, open beside the side panel and level with its row, over the page; it never covers the row it belongs to.
 *
 * @version 1.2.1
 */
export function InspectorPicker({ title, open = true, onClose, narrow, bare, children }: InspectorPickerProps) {
  const tx = useWords(), box = useRef<HTMLDivElement>(null), mark = useRef<HTMLSpanElement>(null), sl = slots(children), foot = sl.get('foot');
  const p = usePresence(open, '--popover-leaving-drop-out-animation');
  const keys = useFocusScope(box, {
    open: open && !!onClose, onClose, outside: true,
    first: (b) => b.querySelector<HTMLElement>('[aria-checked="true"],[aria-pressed="true"]'),
  });
  useLayoutEffect(() => {
    const el = box.current, at = mark.current, pane = at?.closest<HTMLElement>('.sk-insp');
    const row = at?.closest('.sk-insp__row,.sk-insp__head') || at?.parentElement;
    if (!p.mounted || !el || !pane || !row) return undefined;
    lift(el);
    const fit = () => placeBeside(el, pane, row);
    fit();
    const stop = follow(el, fit), size = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    size?.observe(el);
    size?.observe(pane);
    return () => { stop(); size?.disconnect(); };
  }, [p.mounted]);
  return (
    <span ref={mark} className="sk-insp__mark">
      {p.mounted && (
        <div ref={box} className={cx('sk-popover sk-insppick', p.leaving && 'is-leaving', narrow && 'is-narrow')} role="dialog" aria-label={title} onKeyDown={onClose && keys}>
          {!bare && (
            <div className="sk-insp__head">
              <h3 className="sk-insp__title">{title}</h3>
              <span className="sk-insp__tools">{sl.get('actions')}<IconButton variant="plain" icon="close" label={tx('close')} onClick={onClose} /></span>
            </div>
          )}
          {sl.body}
          {foot && <div className="sk-insppick__foot">{foot}</div>}
        </div>
      )}
    </span>
  );
}

/* Left of the panel and level with the row; on its right where the left has no room; always inside the window */
function placeBeside(el: HTMLElement, pane: HTMLElement, row: Element) {
  const r = pane.getBoundingClientRect(), m = cssLength(el, '--popover-edge-margin') || 8, gap = cssLength(el, '--inspector-picker-gap');
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  el.style.maxHeight = vh - 2 * m + 'px';
  let left = r.left - gap - el.offsetWidth;
  if (left < m) left = Math.min(r.right + gap, vw - m - el.offsetWidth);
  const top = Math.min(row.getBoundingClientRect().top - cssLength(el, '--inspector-picker-pad'), vh - m - el.offsetHeight);
  el.style.left = Math.round(Math.max(m, left)) + 'px';
  el.style.top = Math.round(Math.max(m, top)) + 'px';
}
