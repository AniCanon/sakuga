import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { focusables, useFocusScope } from '../../internal/focus';
import { usePresence } from '../../internal/presence';
import { usePageLock } from '../../internal/pageLock';
import { slots } from '../../internal/slots';
import { useUid } from '../../internal/uid';
import { IconButton } from '../IconButton/IconButton';
import { useWords } from '../../internal/words';
import '../../base.css';
import './Dialog.css';

export interface DialogProps {
  /** Whether it shows. */
  open: boolean;
  /** The task, as its heading; names the dialog. With `media` it is said, not drawn. */
  title: string;
  /** What happens and what it costs, if anything; describes the dialog. */
  description?: string;
  /** A picture that leads the window, edge to edge, with Close on it: an image first, then anything laid over its foot (a logo). Or children in slot="media". */
  media?: ReactNode;
  /** A picture that fills the whole window, behind the words: always dark, with `title` drawn large and the words in a column at
   * the bottom left (below the picture on a phone, scrolling over it). The nodes given are laid one over another and each fills
   * the window, so two can cross-fade. It is decoration. Not with `media`. */
  scene?: ReactNode;
  /** Or children in slot="footer". */
  footer?: ReactNode;
  /** Its width from 768 px up, in px or CSS; below that it takes the screen's width. */
  width?: number | string;
  /** Runs on Escape, Close and a click on the scrim. */
  onClose?: () => void;
  /** The body, stacked in one column; the footer's buttons as slot="footer". */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/* The scrim covers only what the keyboard leaves, so a phone dialog fits above it, and the focused field stays in view in the
   body. Without a visual viewport the scrim keeps the whole window */
function useKeyboardRoom(ref: { current: HTMLElement | null }, on: boolean) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) return undefined;
    const sync = () => {
      const el = ref.current;
      if (!el) return;
      el.style.setProperty('--dialog-viewport-height', vv.height + 'px');
      el.style.setProperty('--dialog-viewport-top', vv.offsetTop + 'px');
      const f = document.activeElement as HTMLElement | null;
      if (f && el.contains(f) && f.closest('.sk-dialog__body') && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' });
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => { vv.removeEventListener('resize', sync); vv.removeEventListener('scroll', sync); };
  }, [on]);
}

/* A scene is decoration: whatever it holds, a link or a video with controls too, is out of Tab's reach. Set on the element, as
   React 18 has no `inert` prop */
const makeInert = (el: HTMLElement | null) => el?.setAttribute('inert', '');

/**
 * Dialog is a window over the page on the web: pickers (photos, a place, a plan), confirmations (unsaved changes) and last
 * checks (what will be sent).
 *
 * Not for the same task in the iOS or Android app (`Sheet`); a menu or a hover card anchored to what opened it (`Popover`);
 * choosing from a searchable list under a field (`Picker`); a confirmation that needs no answer (`Toast`).
 *
 * Accessibility: A modal dialog named by `title`, drawn or not, and described by `description`; a picture in `media` is
 * decoration unless it has its own alt: focus moves to the field a form leads with, else to the dialog itself, which draws no
 * ring and is announced by its title and description; the first Tab reaches its first control, Tab and Shift+Tab stay inside
 * it, a press on its words keeps focus inside, and Escape, "Close" or a click on the scrim run `onClose`. When it closes, focus
 * goes back to what opened it. With the keyboard up, the field being typed in stays in view.
 *
 * @version 1.13
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Dialog({ open, title, description, media, scene, footer, width, onClose, children, className }: DialogProps) {
  const tx = useWords();
  const p = usePresence(!!open, '--dialog-scrim-leaving-out-animation'), sl = slots(children), foot = footer || sl.get('footer'), pic = media || sl.get('media');
  usePageLock(p.mounted);
  const box = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null), desc = useUid('sk-dialog') + '-desc';
  useKeyboardRoom(scrim, p.mounted);
  /* Focus starts in the field a form leads with, so typing starts there; anything else opens on the dialog itself, which draws
     no ring, and the first Tab reaches its first control */
  const keys = useFocusScope(box, { open: !!open, onClose, trap: true,
    first: (b) => {
      const lead = focusables(b.querySelector<HTMLElement>('.sk-dialog__body'))[0];
      return lead && lead.matches('textarea,select,input:not([type="checkbox"]):not([type="radio"]):not([type="range"])') ? lead : b;
    } });
  /* A scene's words change in place (what was bought, what comes next): focus that went with the old words comes back */
  useEffect(() => {
    if (scene && open && box.current && document.activeElement === document.body && document.hasFocus()) box.current.focus({ preventScroll: true });
  });
  /* A scene scrolls where it is short: the field focus opens on is brought into view, and a new step starts at its top */
  const words = useRef<HTMLDivElement>(null), actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const at = document.activeElement;
    if (open && at && words.current?.contains(at)) at.scrollIntoView?.({ block: 'nearest' });
  }, [open]);
  useEffect(() => {
    const at = document.activeElement;
    for (const part of [words.current, actions.current]) {
      if (!part) continue;
      part.scrollTop = 0;
      if (at && part !== at && part.contains(at)) at.scrollIntoView?.({ block: 'nearest' });
    }
  }, [title]);
  /* A part of the scene can change step by itself, without the dialog rendering again */
  const inScene = !!scene;
  useEffect(() => {
    const el = box.current;
    if (!inScene || !open || !el) return undefined;
    const seen = new MutationObserver(() => {
      if (document.activeElement === document.body && document.hasFocus()) el.focus({ preventScroll: true });
    });
    seen.observe(el, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, [inScene, open, p.mounted]);
  if (!p.mounted) return null;
  const close = () => <IconButton variant="media" icon="close" label={tx('close')} onClick={onClose} />;
  if (scene) {
    return (
      <div ref={scrim} className={cx('sk-dialog-scrim sk-dialog-scrim--scene', p.leaving && 'is-leaving')} onClick={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
        <div ref={box} role="dialog" aria-modal="true" aria-label={title} aria-describedby={description ? desc : undefined} onKeyDown={keys} data-theme="dark" className={cx('sk-dialog sk-dialog--scene', className)} style={width ? ({ '--dialog-scene-width': typeof width === 'number' ? width + 'px' : width } as CSSProperties) : undefined}>
          <div ref={makeInert} className="sk-dialog__scene" aria-hidden="true">{scene}</div>
          <div className="sk-dialog__close">{close()}</div>
          <div ref={words} className="sk-dialog__body">
            <div className="sk-dialog__sheet">
              <div aria-live="polite">
                <h2 className="sk-dialog__title">{title}</h2>
                {description && <p className="sk-dialog__desc" id={desc}>{description}</p>}
              </div>
              {sl.body}
            </div>
          </div>
          {foot && <div ref={actions} className="sk-dialog__foot">{foot}</div>}
        </div>
      </div>
    );
  }
  return (
    <div ref={scrim} className={cx('sk-dialog-scrim', p.leaving && 'is-leaving')} onClick={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} aria-describedby={description ? desc : undefined} onKeyDown={keys} className={cx('sk-dialog', pic && 'sk-dialog--media', className)} style={width ? ({ '--dialog-width': typeof width === 'number' ? width + 'px' : width } as CSSProperties) : undefined}>
        {/* A picture leads: no head, so Close sits on the picture and stays there as the body scrolls under it */}
        {pic
          ? <div className="sk-dialog__close">{close()}</div>
          : (
            <div className="sk-dialog__head">
              <div style={{ flex: 1 }}>
                <h2 className="sk-dialog__title">{title}</h2>
                {description && <p className="sk-dialog__desc" id={desc}>{description}</p>}
              </div>
              <IconButton variant="plain" icon="close" label={tx('close')} onClick={onClose} />
            </div>
          )}
        <div className="sk-dialog__body" onScroll={e => e.currentTarget.parentElement!.classList.toggle('is-scrolled', e.currentTarget.scrollTop > 0)}>
          {pic && <div className="sk-dialog__media">{pic}</div>}
          {pic && description && <p className="sk-dialog__desc" id={desc}>{description}</p>}
          {sl.body}
        </div>
        {foot && <div className="sk-dialog__foot">{foot}</div>}
      </div>
    </div>
  );
}
