import { useRef, type MouseEventHandler, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { Glide, useGlide } from '../../internal/glide';
import { useRoving } from '../../internal/roving';
import { GoLink } from '../../internal/link';
import { useUid } from '../../internal/uid';
import { Badge } from '../Badge/Badge';
import type { ButtonTrailing } from '../Button/Button';
import { FieldHelp } from '../FieldHelp/FieldHelp';
import { Icon, type IconName } from '../Icon/Icon';
import { Popover } from '../Popover/Popover';
import { Thumb } from '../Thumb/Thumb';
import '../../base.css';
import './OptionTiles.css';
import { pictureNet } from '../../internal/picture';

export interface TileOption {
  /** What choosing it returns through `onChange`. */
  value: string;
  /** Its name, under its icon or on its card. */
  label: string;
  /** Large tiles: where it goes. With `href` or `onClick` on the options the tiles are ways in (links to pages), not a choice: no chosen state, and `value` on the tiles is not needed. */
  href?: string;
  /** With ways in: runs on a press, for a tile with no `href`. */
  onClick?: MouseEventHandler<HTMLElement>;
  /** Small tiles: a picture that is the choice (a balloon's shape, a pose), drawn where the icon goes. */
  art?: ReactNode;
  /** The icon over its name. */
  icon?: IconName;
  /** Large tiles: a line on what it is or does. */
  description?: string;
  /** Large tiles: the thing's own art on a stage above its name (a pack or a plan). */
  image?: string;
  /** With `art="thumb"`: stands in the picture's frame when there is no image or it can't load, such as the first letter of the name. */
  placeholder?: string;
  /** Where the picture's subject sits, as CSS object-position ("30% 0%"), so the crop keeps it; the centre when left out. The same as Thumb's imagePosition. */
  imagePosition?: string;
  /** Large tiles: what it gives, set as the headline, e.g. "24,990"; as a ButtonTrailing it takes a mark before it and words read after it. */
  amount?: string | ButtonTrailing;
  /** Large tiles: what choosing it charges, under the description, e.g. "~10 a second"; the same shape as amount. */
  cost?: string | ButtonTrailing;
  /** Shown dimmed and cannot be chosen (a plan not open yet). */
  disabled?: boolean;
  /** Large tiles: a short label in the card's corner ("Most chosen"). */
  badge?: string;
  /** Large tiles: a quiet line at the card's foot. */
  footnote?: string;
  /** Large tiles: a value at the row's end, such as what it comes to. Any option with one lays the large tiles as compact rows, one to a line: the picture, then `amount` over `label` and `description`, then this. */
  end?: string;
  /** With `end` on a large row, a second reading of the same value on one quiet line below it, such as "about £16". */
  endNote?: string;
  /** With `end`: the value it replaces, above it and struck through. */
  endWas?: string;
  /** With `endWas`: what a screen reader hears before it, since a line through words isn't heard, such as "instead of". Without
   *  it the replaced value is left unread. */
  endWasLabel?: string;
  /** Large tiles: keeps `label` as the tile's name for a screen reader without drawing it, where the lines under `amount` say enough. */
  labelHidden?: boolean;
}

/** The icon tile picker: one or many options, each with an icon. */
export interface OptionTilesProps {
  /** The choice's label, over the tiles; it names the group. */
  label?: string;
  /** The label's id, which names the tiles. */
  id?: string;
  /** The tiles, in order. */
  options: TileOption[];
  /** A tool's menu: one row of tiles, a menu of radios, its own anchored surface (never inside a Popover); choosing one closes it. */
  menu?: boolean;
  /** With `menu`: false plays its exit, then it unmounts. Default true. */
  open?: boolean;
  /** With `menu`: Escape, a press outside or a choice runs it, and focus goes back. */
  onClose?: () => void;
  /** With `menu`: lined up with the button's start (default) or end edge. */
  align?: 'start' | 'end';
  /** Not needed when the tiles are ways in (options with href). */
  value?: string | string[];
  /** Several can be chosen; `value` is then a list. */
  multiple?: boolean;
  /** lg: choice cards with description, footnote and badge. */
  size?: 'lg';
  /** Tiles to a row. */
  columns?: number;
  /** Large tiles with `image`: "fill" lays each option's picture across the top of its tile, edge to edge, cropped to 3:2 (a scene, such as who lives in a series); left out, the image is art on a stage. "thumb" lays each option as a row: a small 16:9 picture, the words beside it and a tick at the end of each chosen one (things a person made, such as albums); one column. */
  art?: 'stage' | 'fill' | 'thumb';
  /** Each tile's icon size in px. */
  iconSize?: number;
  /** The chosen option's one-line description, under the tiles, so the creator learns what it does. */
  note?: string;
  /** An ⓘ beside the label that explains the choice (a FieldHelp). */
  help?: { title: string; text: ReactNode };
  /** Shows the help's tip open (a board). */
  helpOpen?: boolean;
  /** Names the group when there is no label. */
  ariaLabel?: string;
  /** The id of words that describe the group, such as a status line under the tiles, heard with it. */
  describedBy?: string;
  /** Called with the value chosen (or unchosen, with `multiple`). */
  onChange?: (value: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

function price(v: string | ButtonTrailing, className: string) {
  const t = typeof v === 'string' ? { value: v } as ButtonTrailing : v;
  return <span className={className}>{t.mark}{t.value}{t.label && <span className="sk-sr">{' ' + t.label}</span>}</span>;
}

/* A small tile's picture: its own art, else its icon */
function glyph(o: TileOption, iconSize?: number) {
  if (o.art) return <span className="sk-tile__pic" aria-hidden="true">{o.art}</span>;
  return o.icon && <Icon name={o.icon} size={iconSize || 'var(--option-tile-icon-size)'} />;
}

/* OptionTiles as a tool's menu (balloon kinds over the Dialogue tool): one row of picture tiles, menuitemradio, roving arrows. It is
   its own anchored surface: Popover draws the one box, places it, holds focus, and closes on Escape or a press outside */
function TileMenu(props: OptionTilesProps) {
  const box = useRef<HTMLDivElement>(null);
  const keys = useRoving(box, { selector: '[role="menuitemradio"]', axis: 'x', active: '[aria-checked="true"]' });
  return (
    <Popover
      open={props.open}
      onClose={props.onClose}
      align={props.align || 'start'}
      role="menu"
      label={props.label}
      className={cx('sk-tilemenu', props.className)}
      onKeyDown={keys}
    >
      <div ref={box} className="sk-tilemenu__row">
        {(props.options || []).map((o) => (
          <button
            key={o.value}
            type="button"
            role="menuitemradio"
            aria-checked={props.value === o.value ? 'true' : 'false'}
            className="sk-tile"
            disabled={o.disabled}
            onClick={() => {
              if (props.onChange) props.onChange(o.value);
              if (props.onClose) props.onClose();
            }}
          >
            {glyph(o, props.iconSize)}{o.label}
          </button>
        ))}
      </div>
    </Popover>
  );
}

/**
 * OptionTiles is a picker you see: a grid of tiles, each an icon or a picture over a short name, for a shape, a layout, a
 * style, the weather or a format.
 *
 * Not for a short list of plain words (`Select`); two to four views of the same thing (`SegmentedControl`); one setting on or
 * off (`Switch`); one thing among many, with pictures and search (`Picker`).
 *
 * Accessibility: With `menu` the tiles are a menu named by `label`, each a menu item radio ("checked" when chosen); the arrows
 * move along it and choose, Home and End go to the ends, and Escape closes it. Ways in (options with `href`) are a group named
 * by `label`, each tile a link (a button with `onClick` alone) read as its name and description. With one choice the tiles are
 * a radio group: one Tab stop, on the chosen tile (the first when none is), so a Dialog opens on the chosen tile; the arrows
 * move to a tile and choose it, Home and End go to the first and last, and an option's `disabled` is skipped. With `multiple`
 * each tile is a toggle button: Tab focuses each one, and Enter or Space picks it. A screen reader hears the group, named by
 * the words of `label` (or `ariaLabel`), then each tile with its name, as a radio ("checked" when chosen) or with `multiple` a
 * toggle button ("pressed"), large tiles adding the badge, the amount or cost with its label ("24,990 credits"), the
 * description and the footnote, with icons, art, a stand-in letter and the tick hidden. In a row, a screen reader hears
 * `endWasLabel` and `endWas` when both are present, then `end` followed by `endNote` as part of the same option.
 *
 * @version 1.9
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function OptionTiles(props: OptionTilesProps) {
  return props.menu ? <TileMenu {...props} /> : <Tiles {...props} />;
}

function Tiles(props: OptionTilesProps) {
  const multi = !!props.multiple;
  const values = multi ? ((props.value as string[]) || []) : [props.value as string];
  const isOn = (v: string) => values.indexOf(v) >= 0;
  const note = props.note !== undefined ? props.note : null;
  const lg = props.size === 'lg', ends = lg && (props.options || []).some((o) => o.end !== undefined);
  const thumb = lg && !ends && props.art === 'thumb', columns = thumb || ends ? 1 : props.columns;
  const grid = useRef<HTMLDivElement>(null), nameId = useUid('sk-tiles') + '-name';
  /* One choice is a radio group: one Tab stop on the chosen tile, the arrows moving to a tile and choosing it */
  const rove = useRoving(grid, { selector: '.sk-tile[role=radio]', select: true });
  const state = (o: TileOption) => (multi ? { 'aria-pressed': isOn(o.value) ? 'true' as const : 'false' as const } : { role: 'radio', 'aria-checked': isOn(o.value) ? 'true' as const : 'false' as const });
  useGlide(grid, '.sk-tile[aria-checked="true"]', false, [props.value, props.options, multi, lg, columns, props.art, props.iconSize]);
  /* Large tiles that go somewhere are links to pages, not a choice: a group with no chosen state */
  const ways = lg && (props.options || []).some((o) => o.href || o.onClick);
  /* The group is named by the label's words alone, so the help button beside them stays out of its name */
  return (
    <div className={cx('sk-field', props.className)}>
      {props.label && (
        <div className="sk-field__label" id={props.id}>
          <span id={nameId}>{props.label}</span>
          {props.help && <FieldHelp label={props.label} title={props.help.title} open={props.helpOpen}>{props.help.text}</FieldHelp>}
        </div>
      )}
      <div ref={grid} className={cx('sk-tiles', lg && 'sk-tiles--lg', lg && columns === 1 && !thumb && !ends && 'sk-tiles--rows', lg && !ends && props.art === 'fill' && 'sk-tiles--fill', ends && 'sk-tiles--ends', thumb && 'sk-tiles--thumb')} role={multi || ways ? 'group' : 'radiogroup'} onKeyDown={multi || ways ? undefined : rove}
        aria-labelledby={props.label ? nameId : undefined} aria-label={props.label ? undefined : props.ariaLabel} aria-describedby={props.describedBy} style={{ gridTemplateColumns: 'repeat(' + (columns || (lg ? 3 : 4)) + ', minmax(0, 1fr))' }}>
        {multi ? null : <Glide />}
        {(props.options || []).map((o) => {
          const click = () => { if (props.onChange) props.onChange(o.value); };
          if (lg) {
            const endNote = o.end && o.endNote;
            const className = cx('sk-tile sk-tile--lg', o.image && !thumb && !ends && 'has-image', endNote && 'has-end-note');
            const words = (
              <>
                <span className={o.labelHidden ? 'sk-sr' : 'sk-tile__title'}>{o.label}{o.badge && <span className="sk-sr">{', ' + o.badge}</span>}</span>
                {o.amount && price(o.amount, 'sk-tile__amount')}
                {o.description && <span className="sk-tile__text">{o.description}</span>}
                {o.cost && price(o.cost, 'sk-tile__cost')}
                {o.footnote && <span className="sk-tile__foot">{o.footnote}</span>}
              </>
            );
            const card = ends ? (
              <>
                <span className="sk-tile__pic" aria-hidden="true">{o.image && <img {...pictureNet} src={o.image} alt="" style={o.imagePosition ? { objectPosition: o.imagePosition } : undefined} />}</span>
                <span className="sk-tile__words">{words}</span>
                {o.badge && <span aria-hidden="true"><Badge>{o.badge}</Badge></span>}
                {o.end !== undefined && (
                  <span className="sk-tile__end">
                    {o.endWas && <span className="sk-tile__was" aria-hidden={o.endWasLabel ? undefined : true}>{o.endWasLabel && <span className="sk-sr">{o.endWasLabel + ' '}</span>}<s>{o.endWas}</s></span>}
                    <span>{o.end}</span>
                    {endNote && <span className="sk-tile__end-note" dir="auto">{endNote}</span>}
                  </span>
                )}
              </>
            ) : thumb ? (
              <>
                <span className="sk-tile__thumb" aria-hidden="true"><Thumb image={o.image} placeholder={o.placeholder || ''} imageStyle={o.imagePosition && 'object-position:' + o.imagePosition} /></span>
                <span className="sk-tile__words">{words}</span>
                {o.badge && <span aria-hidden="true"><Badge>{o.badge}</Badge></span>}
                {!ways && <span className="sk-tile__tick">{isOn(o.value) && <Icon name="check" size="var(--option-tiles-thumb-tick-size)" />}</span>}
              </>
            ) : (
              <>
                {o.image && <span className="sk-tile__art" aria-hidden="true"><img {...pictureNet} src={o.image} alt="" style={o.imagePosition ? { objectPosition: o.imagePosition } : undefined} /></span>}
                {(o.icon || o.badge || !o.image) && <span className="sk-tile__top">{o.icon && <Icon name={o.icon} size="var(--option-tile-top-icon-size)" />}{o.badge && <span aria-hidden="true"><Badge>{o.badge}</Badge></span>}</span>}
                {words}
              </>
            );
            if (ways) return <GoLink key={o.value || o.label} href={o.href} onClick={o.onClick} className={className}>{card}</GoLink>;
            return <button key={o.value} type="button" className={className} disabled={o.disabled} onClick={click} {...state(o)}>{card}</button>;
          }
          return (
            <button key={o.value} type="button" className="sk-tile" disabled={o.disabled} onClick={click} {...state(o)}>
              {glyph(o, props.iconSize)}{o.label}
            </button>
          );
        })}
      </div>
      {note && <p className="sk-field__note">{note}</p>}
    </div>
  );
}
