import type { ReactNode } from 'react';
import { Button, type IconName } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import '../../base.css';
import '../../ui/Button/Button.css';
import './PanelSection.css';

/** Slot: slot="footer". */
export interface PanelSectionProps {
  /** The group's heading. */
  label: string;
  /** How many rows it holds, beside the heading. */
  count?: string | number;
  /** The section's one way to add to it ("New bond"), at the end of the label's line: a new row is made where the rows are, never from a button under them. */
  action?: { label: string; icon?: IconName; onClick?: () => void; disabled?: boolean };
  /** The line after the rows (as slot="footer"). */
  footer?: ReactNode;
  /** The rows, EntityRows; a short line after them as slot="footer". */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * PanelSection is a labelled group of rows with its count on the right ("Changes 3").
 *
 * Not for the head of the panel itself (`PanelHeader`); a group outside Story, such as a faction in a list (`SectionHeader`);
 * Studio's folded section with its current value (`PanelRow`); rows outside Story that open pages (`List`).
 *
 * Accessibility: Not focusable itself; the label and its count are a level-3 heading ("Changes 3"), then the action's button,
 * then the rows and the footer in order.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function PanelSection({ label, count, action, footer, children, className }: PanelSectionProps) {
  const sl = slots(children);
  const heading = <p className="sk-psec__label" role="heading" aria-level={3}>{label}{count !== undefined && count !== '' && <span>{count}</span>}</p>;
  return (
    <section className={cx('sk-psec', className)}>
      {/* With `action` the count sits by the label, and the section's one way to add to it ends that line, never under the rows */}
      {action && action.label ? (
        <div className="sk-psec__head">
          {heading}
          <Button variant="ghost" size="sm" icon={action.icon} onClick={action.onClick} disabled={action.disabled}>{action.label}</Button>
        </div>
      ) : heading}
      <div className="sk-psec__body">{sl.body}</div>{footer || sl.get('footer')}
    </section>
  );
}
