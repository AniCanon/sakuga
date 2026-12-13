import { Fragment, isValidElement, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { Icon, IconButton, Popover, Sheet, type IconName } from '@anicanon/sakuga/ui';
import { useWords } from '../../internal/words';
import { ReaderChoice } from './ReaderChoice';
import { words as ownWords } from './words';

/** A row of Reading options on a phone, such as Like or My list. */
export interface ReaderAction {
  /** Its icon. */
  icon: IconName;
  /** What it does, one or two words. */
  label: string;
  /** Makes it a toggle, which leaves the sheet open. */
  pressed?: boolean;
  /** Runs on a press. */
  onClick?(e: MouseEvent<HTMLButtonElement>): void;
}

interface Direction { dir: 'ltr' | 'rtl'; onDir(dir: 'ltr' | 'rtl'): void }

function DirectionChoice({ dir, onDir }: Direction) {
  const tx = useWords(ownWords);
  return (
    <ReaderChoice label={tx('readingDirection')} value={dir} onChange={onDir}
      options={[{ value: 'ltr', icon: 'read-ltr', label: tx('leftToRight') }, { value: 'rtl', icon: 'read-rtl', label: tx('rightToLeft') }]} />
  );
}

export interface ReaderOptionsProps extends Direction {
  compact: boolean;
  open: boolean;
  button: RefObject<HTMLButtonElement & HTMLAnchorElement>;
  onOpen(open: boolean): void;
  onClose(): void;
  spread: boolean;
  onLayout(layout: 'one' | 'two'): void;
  fit: 'page' | 'width';
  onFit(fit: 'page' | 'width'): void;
}

/* The bar's Reading options button and, on a desk, the options over it. On a phone they are the ReaderSheet */
export function ReaderOptions({ compact, open, button, onOpen, onClose, spread, onLayout, fit, onFit, dir, onDir }: ReaderOptionsProps) {
  const tx = useWords(ownWords);
  return (
    <span className="sk-reader__optwrap">
      <IconButton ref={button} variant="plain" icon="settings" label={tx('readingOptions')} hint={!compact} pressed={open} aria-haspopup="dialog" aria-expanded={open ? 'true' : 'false'} onClick={() => onOpen(!open)} />
      {!compact && (
        <Popover open={open} anchored align="end" label={tx('readingOptions')} className="sk-reader__opts" onClose={onClose}>
          <ReaderChoice label={tx('readerPages')} value={spread ? 'two' : 'one'} onChange={onLayout}
            options={[{ value: 'two', icon: 'two-pages', label: tx('twoPages') }, { value: 'one', icon: 'one-page', label: tx('onePage') }]} />
          <ReaderChoice label={tx('pageSize')} value={fit} onChange={onFit}
            options={[{ value: 'page', icon: 'whole-page', label: tx('wholePage') }, { value: 'width', icon: 'fill-width', label: tx('fillWidth') }]} />
          <DirectionChoice dir={dir} onDir={onDir} />
        </Popover>
      )}
    </span>
  );
}

const isAction = (a: ReaderAction | ReactNode): a is ReaderAction => !!a && typeof a === 'object' && !isValidElement(a) && 'label' in a;

export interface ReaderSheetProps extends Direction {
  open: boolean;
  onClose(): void;
  actions?: ReactNode;
  rows?: ReactNode | (ReaderAction | ReactNode)[];
}

/* Reading options on a phone: the direction, then the app's rows. It stands at the reader's root, over both bars */
export function ReaderSheet({ open, onClose, actions, rows, dir, onDir }: ReaderSheetProps) {
  const tx = useWords(ownWords);
  const row = (a: ReaderAction | ReactNode, i: number) => (isAction(a)
    ? (
      <button key={i} type="button" className="sk-menu__item" aria-pressed={a.pressed} onClick={(e) => { a.onClick?.(e); if (a.pressed === undefined) onClose(); }}>
        <Icon name={a.icon} size="var(--icon-size-md)" />
        <span className="sk-menu__label">{a.label}</span>
      </button>
    )
    : <Fragment key={i}>{a}</Fragment>);
  return (
    <Sheet open={open} title={tx('readingOptions')} doneLabel={null} className="sk-reader__sheet" onClose={onClose}>
      <DirectionChoice dir={dir} onDir={onDir} />
      {(rows || actions) && <div className="sk-reader__acts">{Array.isArray(rows) ? rows.map(row) : rows || <span className="sk-reader__actions">{actions}</span>}</div>}
    </Sheet>
  );
}
