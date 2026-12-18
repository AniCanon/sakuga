import { useRef } from 'react';
import { Icon } from '@anicanon/sakuga/ui';
import { MoreWrap, type CardMenu } from '../../ui/MoreWrap/MoreWrap';
import { cx } from '../../internal/cx';
import { useRoving } from '../../internal/roving';
import { useWords } from '../../internal/words';
import type { MangaFrame } from '../MangaPage/MangaPage';
import { TemplatePicture } from '../TemplatePicture/TemplatePicture';
import { words as ownWords } from './words';
import '../../base.css';
import '../TemplatePicture/TemplatePicture.css';
import '../../ui/MoreWrap/MoreWrap.css';
import './TemplateTiles.css';

/** A page template: its name, and its frames as on MangaPage. */
export interface PageTemplate {
  /** What `value` and `onChange` carry. */
  value: string;
  /** Its name, under its picture. */
  label: string;
  /** Its frames, as on MangaPage (with `points` and `inset`). */
  frames?: MangaFrame[];
  /** The frame the template is built round, drawn in screentone. */
  focus?: number;
  /** A template of the creator's own: its ⋯ in the picture's corner (Rename, Remove). */
  menu?: CardMenu;
}

export interface TemplateTilesProps {
  /** The templates to choose from. */
  templates: PageTemplate[];
  /** The chosen template's value. */
  value?: string;
  /** Called with a template's value when it is chosen. */
  onChange?: (value: string) => void;
  /** Tiles to a row. */
  columns?: number;
  /** `rtl` mirrors every picture, as a right-to-left issue's pages will be. */
  dir?: 'ltr' | 'rtl';
  /** A first tile that keeps the page's own layout as a template ("Save this page"). */
  save?: { label: string; onClick?: () => void };
  /** Names the group. Default "Templates". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

const mirror = (f: MangaFrame): MangaFrame =>
  f.points ? { ...f, points: f.points.map((q) => ({ x: 100 - q.x, y: q.y })) } : { ...f, x: 100 - (f.x ?? 0) - (f.w ?? 0) };

/**
 * TemplateTiles is page templates to choose from: each a picture of the page's frames with its name under it. The page itself
 * shows the choice with its own pictures before anything changes.
 *
 * Not for choices that are clearer as icons (`OptionTiles`); a layout offered by the Director (`MangaPage` `proposal`).
 *
 * Accessibility: A radio group named by `label` (else "Templates"): one Tab stop, on the chosen tile; the arrows move and
 * choose, Home and End go to the ends. Each tile is read by its name; the pictures are hidden. `save` is a button before the
 * group. A tile with `menu` keeps its own ⋯ after it, a Tab stop of its own named "More for {name}" (or `menu.label`), shown
 * while the tile is under the pointer or has focus, and always on a screen without hover; it says it opens a menu, and Escape
 * closes the menu and puts focus back on it. In forced colours the chosen picture has a Highlight outline.
 *
 * @version 1.2
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function TemplateTiles({ templates, value, onChange, columns, dir, save, label, className }: TemplateTilesProps) {
  const tx = useWords(ownWords);
  const box = useRef<HTMLDivElement>(null);
  const rove = useRoving(box, { selector: '.sk-tpltile[role=radio]', select: true });
  const rtl = dir === 'rtl';
  return (
    <div
      ref={box}
      className={cx('sk-tpltiles', className)}
      role="radiogroup"
      aria-label={label || tx('pageTemplates')}
      onKeyDown={rove}
      style={columns ? { gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))' } : undefined}
    >
      {save && (
        <button type="button" className="sk-tpltile is-save" onClick={save.onClick}>
          <span className="sk-tpltile__art"><Icon name="plus" size="var(--tpltile-save-icon-size)" /></span>
          <span className="sk-tpltile__name">{save.label}</span>
        </button>
      )}
      {(templates || []).map((t) => {
        const tile = (
          <button key={t.value} type="button" role="radio" aria-checked={value === t.value ? 'true' : 'false'} className="sk-tpltile" onClick={() => onChange?.(t.value)}>
            <span className="sk-tpltile__art"><TemplatePicture frames={rtl ? (t.frames || []).map(mirror) : t.frames} focus={t.focus} /></span>
            <span className="sk-tpltile__name">{t.label}</span>
          </button>
        );
        return t.menu ? <MoreWrap key={t.value} menu={t.menu} name={t.label} className="sk-tpltile-wrap" variant="media" align="start">{tile}</MoreWrap> : tile;
      })}
    </div>
  );
}
