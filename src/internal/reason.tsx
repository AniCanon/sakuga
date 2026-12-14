import { useEffect, useRef, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { useTip, useTipPlace, type TipSide } from './tip';
import { useUid } from './uid';
import '../ui/Hint/Hint.css';

interface Explained {
  disabled?: boolean;
  reason?: string;
  reasonOpen?: boolean;
  'aria-describedby'?: string;
  /* any: the control's own element decides which event it hands on */
  onPointerEnter?: (e: any) => void;
  onPointerLeave?: (e: any) => void;
  onFocus?: (e: any) => void;
  onBlur?: (e: any) => void;
}

/** A control that is off and says why (`disabled` with `reason`): it looks disabled and does nothing, but keeps its place in the
 *  tab order. The reason shows over it as a Hint does, at once on a press, and is read after its name. `name` is written above the
 *  reason where the control shows no words of its own. Everything it adds sits inside the control, so a control that goes off while
 *  it has focus keeps it, and no layout around it changes. */
export function useReason(props: Explained, name?: string, side?: TipSide): { off: boolean; attrs: Record<string, unknown>; words: ReactNode } {
  const why = props.disabled && props.reason ? props.reason : '';
  const id = useUid('sk-why'), t = useTip(!!why), tip = useRef<HTMLSpanElement>(null);
  const open = !!why && (t.on || !!props.reasonOpen);
  useTipPlace(tip, open, side);
  useEffect(() => {
    if (!t.on) return undefined;
    const away = (e: Event) => { const by = tip.current?.parentElement; if (by && !by.contains(e.target as Node)) t.hide(); };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [t.on]);
  if (!why) return { off: false, attrs: {}, words: null };
  return {
    off: true,
    attrs: {
      disabled: undefined,
      'aria-disabled': 'true',
      'data-explained': '',
      'aria-describedby': [props['aria-describedby'], id].filter(Boolean).join(' '),
      onClick: (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); t.show(true); },
      onPointerEnter: (e: PointerEvent) => { props.onPointerEnter?.(e); t.show(false); },
      onPointerLeave: (e: PointerEvent) => { props.onPointerLeave?.(e); t.hide(); },
      onFocus: (e: FocusEvent<HTMLElement>) => { props.onFocus?.(e); if (e.currentTarget.matches(':focus-visible')) t.show(true); },
      onBlur: (e: FocusEvent) => { props.onBlur?.(e); t.hide(); },
    },
    words: (
      <>
        <span id={id} hidden>{why}</span>
        {open && (
          <span ref={tip} className="sk-hint sk-hint--reason" aria-hidden="true">
            {name && <b>{name}</b>}
            <span>{why}</span>
          </span>
        )}
      </>
    ),
  };
}
