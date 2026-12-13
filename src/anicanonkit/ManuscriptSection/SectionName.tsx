import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';

interface SectionNameProps {
  title: string;
  slug?: boolean;
  /** Called once: with the new name, trimmed, or null when the name stays as it was. */
  onDone: (title: string | null) => void;
}

/* A section's heading while it is renamed, in the heading's own type. Enter or leaving it saves, Escape leaves the name as it was;
   it ends once. */
export function SectionName({ title, slug, onDone }: SectionNameProps) {
  const tx = useWords(ownWords);
  const [value, setValue] = useState(title);
  const field = useRef<HTMLInputElement>(null);
  const ended = useRef(false);
  const from = useRef<Element | null>(null);
  useEffect(() => {
    from.current = document.activeElement;
    /* A beat later: the menu that opened it gives focus back to its button as it closes */
    const timer = setTimeout(() => {
      const el = field.current;
      if (!el) return;
      if (document.activeElement !== document.body) from.current = document.activeElement;
      el.focus();
      el.select();
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const end = (save: boolean, back: boolean) => {
    if (ended.current) return;
    ended.current = true;
    const name = value.trim(), el = from.current;
    onDone(save && name && name !== title ? name : null);
    if (back && el instanceof HTMLElement && el !== document.body) setTimeout(() => { if (el.isConnected) el.focus(); }, 0);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); end(true, true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false, true); }
  };
  return (
    <input ref={field} type="text" className={cx('sk-msec__name', slug && 'is-slug')} aria-label={tx('sectionTitle')} value={value} autoComplete="off"
      onChange={(e) => setValue(e.target.value)} onBlur={() => end(true, false)} onKeyDown={onKeyDown} />
  );
}
