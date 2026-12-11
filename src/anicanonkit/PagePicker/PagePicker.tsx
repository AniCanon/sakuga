import { useRef } from 'react';
import { cx } from '../../internal/cx';
import { useRoving } from '../../internal/roving';
import { MangaPage } from '../MangaPage/MangaPage';
import '../../base.css';
import '../MangaPage/MangaPage.css';
import './PagePicker.css';

/** One page to choose: its picture and its name. */
export interface PageOption {
  /** What `value` and `onChange` carry. */
  value: string;
  /** The page's picture. */
  image: string;
  /** Its name ("Front cover", "Page 3"); names its radio. */
  label: string;
}

/** Manga: drawn pages to choose one from, each its MangaPage, the chosen one ringed. */
export interface PagePickerProps {
  /** Names the group ("Cover"). */
  label: string;
  /** The chosen page's value. */
  value?: string;
  /** Called with a page's value when it is chosen. */
  onChange?: (value: string) => void;
  /** The pages, in reading order. */
  options: PageOption[];
  /** Each page's width, in px. Default 40. */
  width?: number;
  /** Shows the choice and takes no press. */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * PagePicker chooses one of an issue's drawn pages by its picture: each page its MangaPage, the chosen one ringed. The cover on
 * Publish.
 *
 * Not for page layouts from templates (`TemplateTiles`); a colour (`SwatchPicker`); every page with its stage, to open one
 * (`PageWall`); a page on its own (`MangaPage`).
 *
 * Accessibility: A radio group named by `label` and one Tab stop, on the chosen page (the first when none is): the arrows move to
 * a page and choose it, Home and End go to the first and last. Each page is a radio named by its label and "checked" when chosen;
 * its picture is hidden. With `disabled` the pages take no press and leave the tab order. Each page is reached 44 px wide however
 * narrow it is drawn. In forced colours the chosen page keeps MangaPage's Highlight outline.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function PagePicker({ label, value, onChange, options, width = 40, disabled, className }: PagePickerProps) {
  const box = useRef<HTMLDivElement>(null);
  const rove = useRoving(box, { selector: '.sk-pagepick__page', select: true });
  return (
    <div ref={box} className={cx('sk-pagepick', className)} role="radiogroup" aria-label={label} data-theme="light" onKeyDown={rove}>
      {(options || []).map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on ? 'true' : 'false'} aria-label={o.label} className="sk-pagepick__page"
            disabled={disabled} onClick={onChange ? () => onChange(o.value) : undefined}>
            <MangaPage width={width} image={o.image} label={o.label} selected={on} />
          </button>
        );
      })}
    </div>
  );
}
