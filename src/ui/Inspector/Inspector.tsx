import type { MouseEventHandler, ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import { InspectorTextButton } from './InspectorTextButton';
import '../../base.css';
import './Inspector.css';

export interface InspectorProps {
  /** The panel's name for a screen reader: "Panel 5.3". */
  label: string;
  /** The way out, at the foot: Delete panel. `reason` says why it is off. */
  remove?: { label: string; onClick?: MouseEventHandler; disabled?: boolean; reason?: string };
  /** The one action that draws or spends; slot="foot" does the same. */
  foot?: ReactNode;
  /** Its `InspectorSection`s. slot="foot" holds the one action that draws or spends. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Inspector is the side panel of an editor: what is selected at the top, then its controls in sections, every row the same height
 * and only what is typed in a field. The way out and the foot stay put while the body scrolls.
 *
 * Not for a panel about a story or a character (`PanelHeader` and `PanelSection`); facts that aren't edited here (`PropertyList`,
 * `FactList`); a form saved as one (`Field`); a message about the whole page (`Notice`).
 *
 * Accessibility: A group named by `label`; each section is a region named by its title, under a heading. The way out can still be
 * reached while it is off, and its reason is read.
 *
 * @version 1.2.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Inspector({ label, remove, foot: given, children, className }: InspectorProps) {
  const sl = slots(children), foot = sl.get('foot') || given;
  return (
    <div className={cx('sk-insp', className)} role="group" aria-label={label}>
      <div className="sk-insp__body">{sl.body}</div>
      {remove && <div className="sk-insp__gone"><InspectorTextButton icon="trash" tone="danger" {...remove} /></div>}
      {foot && <div className="sk-insp__foot">{foot}</div>}
    </div>
  );
}
