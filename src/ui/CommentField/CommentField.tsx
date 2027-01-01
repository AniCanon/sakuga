import { useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { useUid } from '../../internal/uid';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import { Button } from '../Button/Button';
import { CastAvatar } from '../CastAvatar/CastAvatar';
import '../../base.css';
import '../TextField/TextField.css';
import '../Comment/Comment.css';
import './CommentField.css';

export interface CommentFieldProps {
  /** The viewer's face; without it, `initial`. */
  image?: string;
  /** Shown in the circle until there is a face. */
  initial?: string;
  /** The viewer's name, for their face. */
  name?: string;
  /** The field's words while it is empty, and its name. Default "Add a comment". */
  placeholder?: string;
  /** The words to start with. */
  value?: string;
  /** Called as the words change. */
  onChange?: (text: string) => void;
  /** Called with the words, trimmed, on Post or Return (Cmd/Ctrl and Return too); the field then empties. Shift and Return makes a new line. */
  onSubmit?: (text: string) => void;
  /** Post's label. Default "Post". */
  submitLabel?: string;
  /** Adds Cancel beside Post; it empties the field. */
  onCancel?: () => void;
  /** Holds the field and Post while it posts. */
  busy?: boolean;
  /** Signed out: "Sign in to comment" and Sign in, in place of the field. */
  signedOut?: { label?: string; onSignIn?: () => void };
  /** Why comments are closed, in place of all of it. */
  off?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Where a viewer writes a comment: their face, a field that grows with the words, and Post. Signed out it asks them to sign in;
 * with `off` it says why comments are closed, and nothing can be written.
 *
 * Accessibility: The field is named by its placeholder ("Add a comment"); Post is a submit button, and Return posts (Shift and Return
 * makes a new line). Signed out, Sign in is a
 * button after the words that ask for it.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function CommentField(props: CommentFieldProps) {
  const tx = useWords(ownWords);
  const [val, setVal] = useState(props.value || '');
  const area = useRef<HTMLTextAreaElement>(null), id = useUid('sk-cfield');
  useLayoutEffect(() => {
    // Native sizing also follows font changes between keystrokes.
    if (globalThis.CSS?.supports?.('field-sizing', 'content')) return;
    const el = area.current;
    if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
  }, [val]);
  if (props.off) return <p className={cx('sk-cfield__off', props.className)}>{props.off}</p>;
  const face = <CastAvatar size={36} image={props.image} initial={props.initial || (props.name || '').charAt(0) || undefined} label={props.name} />;
  if (props.signedOut) {
    return (
      <div className={cx('sk-cfield', 'is-out', props.className)}>
        {face}
        <div className="sk-cfield__box">
          <span className="sk-cfield__ask">{props.signedOut.label || tx('signInToComment')}</span>
          <div className="sk-cfield__acts"><Button variant="secondary" size="sm" onClick={props.signedOut.onSignIn}>{tx('signIn')}</Button></div>
        </div>
      </div>
    );
  }
  const words = val.trim().length > 0;
  const send = () => {
    if (words && props.onSubmit) { props.onSubmit(val.trim()); setVal(''); }
  };
  const placeholder = props.placeholder || tx('addComment');
  return (
    <form className={cx('sk-cfield', props.className)} onSubmit={(e) => { e.preventDefault(); send(); }}>
      {face}
      <div className="sk-cfield__box">
        <textarea ref={area} id={id} rows={1} className="sk-tf__control sk-tf__control--area sk-cfield__area" placeholder={placeholder} aria-label={placeholder}
          value={val} disabled={props.busy}
          onChange={(e) => { setVal(e.target.value); if (props.onChange) props.onChange(e.target.value); }}
          onKeyDown={(e) => {
            // An input method that is still composing (Japanese, Chinese, Korean) takes Return to choose its words, so it posts nothing.
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            send();
          }} />
        {(words || props.value !== undefined) && (
          <div className="sk-cfield__acts">
            {props.onCancel && <Button variant="ghost" size="sm" onClick={() => { setVal(''); props.onCancel!(); }}>{tx('cancel')}</Button>}
            <Button type="submit" variant="primary" size="sm" disabled={!words || props.busy} busy={props.busy}>{props.submitLabel || tx('post')}</Button>
          </div>
        )}
      </div>
    </form>
  );
}
