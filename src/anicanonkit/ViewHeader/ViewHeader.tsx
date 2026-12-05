import { Children, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import '../../base.css';
import '../../ui/IconButton/IconButton.css';
import './ViewHeader.css';

export interface ViewHeaderProps {
  /** The view's name, as its heading. */
  title: string;
  /** A small line over the title: the production it is part of. */
  eyebrow?: string;
  /** A quiet line beside the title: where it stands. */
  meta?: string;
  /** The view's actions: one group beside the title that wraps, and goes under the title when the row has no room for both. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * ViewHeader opens a production view: the view as a quiet `eyebrow`, the `title` (one line, cut with an ellipsis), the `meta`
 * under it, and the view’s actions as children (Maki, then at most one primary): one group beside the title that goes under it,
 * from its left edge, when the row can't hold the title's minimum width and the whole group, and wraps within itself on a narrow
 * view.
 *
 * Not for the top of an app page beside the SideNav (`PageHeader`); opening a shelf (`SectionHeader`); the head of a side panel
 * or an inspector (`PanelHeader`); the editor's top bar with its timecode (`EditorHeader`); the top bar of a full-screen flow
 * (`FlowHeader`).
 *
 * Accessibility: The title is a level-1 heading, with the eyebrow before it and the meta after it read as text; the actions
 * stay in reading order after it, whichever line they sit on.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function ViewHeader({ title, eyebrow, meta, children, className }: ViewHeaderProps) {
  const sl = slots(children);
  const actions = Children.toArray(sl.body).filter(Boolean);
  return (
    <div className={cx('sk-viewhead', className)}>
      <div className="sk-viewhead__text">
        {eyebrow && <span className="sk-viewhead__eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {meta && <span className="sk-viewhead__meta">{meta}</span>}
      </div>
      {actions.length > 0 && <div className="sk-viewhead__actions">{actions}</div>}
    </div>
  );
}
