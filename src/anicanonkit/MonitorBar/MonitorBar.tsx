import type { ReactNode } from 'react';
import { slots } from '../../internal/slots';
import { Hint } from '@anicanon/sakuga/ui';
import '../../base.css';
import '../../ui/IconButton/IconButton.css';
import '../EditorShell/EditorShell.css';
import './MonitorBar.css';

export interface MonitorBarProps {
  /** Where the playhead is, after the transport. */
  timecode?: string;
  /** The whole of a timecode the bar has cut (a page's full title): a Hint over it, and what is read in its place. */
  timecodeHint?: string;
  /** Slots: transport, end. Children are the edit buttons. */
  children?: ReactNode;
}

/**
 * MonitorBar is the bar under the editor's picture: the transport, the timecode, the edit buttons and what sits at the end.
 *
 * Not for a bar of tools that floats over the canvas (`FloatingToolbar`); the status line at the bottom of a view
 * (`StatusBar`).
 *
 * Accessibility: A row with no role of its own: its buttons are in order (transport, edit buttons, end), the timecode is read
 * as text (the whole `timecodeHint` when given) and the separator is hidden.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MonitorBar({ timecode, timecodeHint, children }: MonitorBarProps) {
  const sl = slots(children);
  return (
    <div className="sk-monitorbar">
      {sl.get('transport')}
      {timecode && (timecodeHint
        ? <Hint label={timecodeHint} className="sk-monitorbar__tcwrap">
          <span className="sk-monitorbar__tc" aria-hidden="true">{timecode}</span>
          <span className="sk-sr">{timecodeHint}</span>
        </Hint>
        : <span className="sk-monitorbar__tc">{timecode}</span>)}
      <span className="sk-monitorbar__sep" aria-hidden="true" />
      {sl.body}
      <span className="sk-editor__fill" />
      {sl.get('end')}
    </div>
  );
}
