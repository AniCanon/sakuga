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

/**
 * Dialog is a window over the page on the web: pickers (references, opening frame, video plan), confirmations (story conflicts)
 * and last checks (clip options).
 *
 * Not for the same task in the iOS or Android app (`Sheet`); a menu or a hover card anchored to what opened it (`Popover`);
 * choosing from a searchable list under a field (`Picker`); a confirmation that needs no answer (`Toast`).
 *
 * Accessibility: A modal dialog named by `title`, drawn or not, and described by `description`; a picture in `media` is
 * decoration unless it has its own alt: focus moves to the field a form leads with, else to the dialog itself, which draws no
 * ring and is announced by its title and description; the first Tab reaches its first control, Tab and Shift+Tab stay inside it,
 * a press on its words keeps focus inside, and Escape, "Close" or a click on the scrim run `onClose`. When it closes, focus goes
 * back to what opened it. With the keyboard up, the field being typed in stays in view.
 *
 * @version 1.11
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Dialog({ open, title, description, media, footer, width, onClose, children, className }: DialogProps) {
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
  if (!p.mounted) return null;
  return (
    <div ref={scrim} className={cx('sk-dialog-scrim', p.leaving && 'is-leaving')} onClick={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} aria-describedby={description ? desc : undefined} onKeyDown={keys} className={cx('sk-dialog', pic && 'sk-dialog--media', className)} style={width ? ({ '--dialog-width': typeof width === 'number' ? width + 'px' : width } as CSSProperties) : undefined}>
        {/* A picture leads: no head, so Close sits on the picture and stays there as the body scrolls under it */}
        {pic
          ? <div className="sk-dialog__close"><IconButton variant="media" icon="close" label={tx('close')} onClick={onClose} /></div>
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
