import { useEffect, useLayoutEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { GoLink } from '../../internal/link';
import { tokenPx } from '../../internal/size';
import { slots } from '../../internal/slots';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import { SearchField, type SearchFieldProps } from '../SearchField/SearchField';
import { Skeleton } from '../Skeleton/Skeleton';
import { useWords } from '../../internal/words';
import { useImage, pictureNet } from '../../internal/picture';
import { words as ownWords } from './words';
import '../../base.css';
import '../TextField/TextField.css';
import '../IconButton/IconButton.css';
import '../Popover/Popover.css';
import '../Picker/Picker.css';
import '../Menu/Menu.css';
import '../SearchField/SearchField.css';
import './TopNav.css';

export interface NavLink {
  /** The section's name. */
  label: string;
  /** Where it goes. */
  href?: string;
  /** The section open now. */
  current?: boolean;
  /** Its press, when it has no `href`. */
  onClick?: MouseEventHandler;
}

export interface TopNavProps {
  /** The product at the start: its logo, name and where it leads. */
  brand?: { logo?: string; name?: string; href?: string };
  /** The main sections, in order. */
  links: NavLink[];
  /** Or children with slot="actions": they sit before search and the account. */
  actions?: ReactNode;
  /** Default "Main". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
  /** The account button; onClick runs when it is pressed. `{ loading: true }` keeps the picture's place until you know who is signed in. */
  account?: { loading?: false; name: string; image?: string; onClick?: MouseEventHandler } | { loading: true };
  /** With href the Create button is a link; without, a button that runs onClick. */
  create?: { label?: string; href?: string; onClick?: MouseEventHandler };
  /** false drops the Search button, which shows with an account or create. An object holds the bar's SearchField: Search calls
      onOpen, and while open the field takes the links' place with Close search (onClose) after it. */
  search?: boolean | (SearchFieldProps & { open?: boolean; onOpen?: () => void });
  /** Runs when Search is pressed. */
  onSearch?: MouseEventHandler;
  /** Only slot="actions" is read. */
  children?: ReactNode;
  /** Stays at the top of the window as the page scrolls: a full-width band on the page's surface with a hairline under it. */
  pinned?: boolean;
  /** With pinned, on a page that opens on art: clear over the art (on its dark) until the page moves, then the band in the page's theme. */
  overArt?: boolean;
  /** Sets the clear or solid state from outside (a board, or a page that scrolls a box of its own). */
  scrolled?: boolean;
  /** With pinned: the page's side gutter inside the band, px or a length. */
  gutter?: number | string;
}

/**
 * TopNav is the desktop header: the product's mark and name (`brand`; nothing stands in for a missing name, so always pass it),
 * the main sections as text links, and search and account on the right.
 *
 * Not for navigation on a phone (`TabBar`); the creator's workspace sections (`SideNav`); the top bar of a full-screen flow
 * (`FlowHeader`).
 *
 * Accessibility: A header whose brand link reads the name (the logo is hidden; without `brand.href` the brand is the name
 * alone, not a link), then a navigation named by `label` (default "Main") whose links mark the current page (a link without
 * `href` is a button running its `onClick`, never a link to #); Tab moves through them, then the `actions`, then, when there is
 * an account or Create, "Search" (running `onSearch`, or `search.onOpen`; while searching, the search landmark and "Close
 * search" take the links' place and Search is gone), then Create and the account button ("Your account, Aiko Mori", running
 * `account.onClick`). Links that don't fit fold into "More", a button that opens them as a menu; the current page never folds.
 *
 * @version 1.9
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function TopNav(props: TopNavProps) {
  const tx = useWords(ownWords);
  const brand = props.brand || {};
  const waiting = !!props.account && !!props.account.loading, acct = props.account && !props.account.loading ? props.account : null, actions = props.actions || slots(props.children).get('actions'), acctPic = useImage(acct && acct.image);
  const links = useRef<HTMLElement>(null);
  const sf = props.search && typeof props.search === 'object' ? props.search : null, finding = !!(sf && sf.open), was = useRef(finding), acts = useRef<HTMLDivElement>(null);
  /* Closing the search unmounts the button that held focus: focus goes back to Search, unless it already moved elsewhere */
  useEffect(() => {
    const gone = !document.activeElement || document.activeElement === document.body, btn = acts.current && acts.current.querySelector<HTMLElement>('.sk-nav__find');
    if (was.current && !finding && gone && btn) btn.focus();
    was.current = finding;
  }, [finding]);
  /* The links that fit stay out; the rest fold into More. First the wordmark goes (the mark alone names the product), and only
     then a link folds. The current page never folds: it takes the place of the last link that stays out */
  const all = props.links || [];
  const head = useRef<HTMLElement>(null), measure = useRef<HTMLDivElement>(null), nameRef = useRef<HTMLSpanElement>(null), nameW = useRef(0);
  const [fit, setFit] = useState({ n: all.length, compact: false });
  const [more, setMore] = useState(false);
  let cur = -1;
  all.forEach((l, i) => { if (l.current) cur = i; });
  const labels = all.map((l) => l.label).join('\u0001');
  const chosen = (k: number) => {
    const out: number[] = [];
    for (let i = 0; i < Math.min(k, all.length); i++) out.push(i);
    if (k > 0 && k < all.length && cur >= k) { out.pop(); out.push(cur); }
    return out;
  };
  useLayoutEffect(() => {
    const hd = head.current, ms = measure.current;
    if (!hd || !ms || typeof ResizeObserver === 'undefined') return undefined;
    const run = () => {
      if (nameRef.current && !nameRef.current.classList.contains('sk-sr')) nameW.current = nameRef.current.offsetWidth;
      const cs = getComputedStyle(hd), gap = parseFloat(cs.columnGap) || 0;
      const room = hd.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const brandEl = hd.querySelector<HTMLElement>('.sk-nav__brand'), actsEl = hd.querySelector<HTMLElement>('.sk-nav__actions');
      const bw = brandEl ? brandEl.offsetWidth : 0, aw = actsEl ? actsEl.offsetWidth : 0;
      const bGap = brandEl ? parseFloat(getComputedStyle(brandEl).columnGap) || 0 : 0;
      const full = nameRef.current && nameRef.current.classList.contains('sk-sr') ? bw + nameW.current + bGap : bw;
      const mark = nameW.current ? full - nameW.current - bGap : full;
      const kids = ms.children, w: number[] = [];
      for (let i = 0; i < all.length; i++) w.push(kids[i] ? (kids[i] as HTMLElement).offsetWidth : 0);
      const mw = kids[all.length] ? (kids[all.length] as HTMLElement).offsetWidth : 0, ml = parseFloat(getComputedStyle(ms).marginLeft) || 0;
      const count = (b: number) => {
        const avail = room - b - aw - 2 * gap - ml;
        let sum = 0;
        for (let i = 0; i < all.length; i++) sum += w[i];
        if (sum <= avail) return all.length;
        for (let k = all.length - 1; k >= 0; k--) {
          let used = mw;
          chosen(k).forEach((j) => { used += w[j]; });
          if (used <= avail) return k;
        }
        return 0;
      };
      const withName = count(full);
      let next = { n: withName, compact: false };
      if (withName < all.length) { const bare = count(mark); if (bare > withName) next = { n: bare, compact: true }; }
      setFit((was) => (was.n === next.n && was.compact === next.compact ? was : next));
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(hd);
    const actsNow = hd.querySelector('.sk-nav__actions');
    if (actsNow) ro.observe(actsNow);
    if (document.fonts && document.fonts.ready) void document.fonts.ready.then(run);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remeasured when the links' words, the current page or searching change
  }, [labels, cur, finding]);
  const shown = fit.n >= all.length ? all.map((_, i) => i) : chosen(fit.n);
  const folded = all.filter((_, i) => shown.indexOf(i) < 0);
  /* Pinned, the bar stays at the top of the window. Over art it is clear, on the art's dark, until the page moves; then it takes
     the page's surface and theme. `scrolled` sets it from outside (a board, or an app that scrolls a box) */
  const pin = !!props.pinned, over = pin && !!props.overArt;
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    if (!over || props.scrolled !== undefined) return undefined;
    const on = () => setMoved(window.scrollY > tokenPx('--topnav-pinned-threshold', 1) - 1);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [over, props.scrolled]);
  const solid = !over || (props.scrolled !== undefined ? !!props.scrolled : moved);
  const band = pin ? { paddingLeft: props.gutter, paddingRight: props.gutter } : undefined;
  return (
    <header
      ref={head}
      className={cx('sk-nav', finding && 'is-searching', fit.compact && 'is-compact', pin && 'sk-nav--pinned', pin && (solid ? 'is-solid' : 'is-clear'), props.className)}
      data-theme={over && !solid ? 'dark' : undefined}
      style={band}
    >
      {/* A brand with no address is only the mark, never a link to # */}
      {(() => {
        if (!brand.logo && !brand.name) return null;
        const name = brand.name && <span ref={nameRef} className={cx('sk-nav__name', fit.compact && brand.logo && 'sk-sr')}>{brand.name}</span>;
        return brand.href
          ? <a className="sk-nav__brand" href={brand.href}>{brand.logo && <img {...pictureNet} src={brand.logo} alt="" />}{name}</a>
          : <span className="sk-nav__brand">{brand.logo && <img {...pictureNet} src={brand.logo} alt="" />}{name}</span>;
      })()}
      {/* Every link and More, laid out unseen, so the bar knows how many fit */}
      <div ref={measure} className="sk-nav__links sk-nav__measure" aria-hidden="true">
        {all.map((l) => <a key={l.label} aria-current={l.current ? 'page' : undefined}>{l.label}</a>)}
        <button type="button" tabIndex={-1} className="sk-nav__more">{tx('navMore')}<Icon name="chevron-down" size="var(--topnav-more-icon-size)" /></button>
      </div>
      {finding && (() => {
        const { open: _open, onOpen: _onOpen, ...field } = sf!;
        return (
          <div className="sk-nav__search">
            <SearchField autoFocus {...field} />
            <IconButton variant="plain" icon="close" label={tx('closeSearch')} onClick={sf!.onClose} />
          </div>
        );
      })()}
      <nav ref={links} className="sk-nav__links" aria-label={props.label || tx('mainNav')} hidden={finding || undefined}>
        {shown.map((i) => {
          const l = all[i];
          return <GoLink key={l.label} href={l.href} onClick={l.onClick} aria-current={l.current ? 'page' : undefined}>{l.label}</GoLink>;
        })}
        {folded.length > 0 && (
          <button type="button" className="sk-nav__more" aria-haspopup="menu" aria-expanded={more ? 'true' : 'false'} onClick={() => setMore(!more)}>
            {tx('navMore')}
            <Icon name="chevron-down" size="var(--topnav-more-icon-size)" />
          </button>
        )}
        {folded.length > 0 && more && (
          <Menu label={tx('navMore')} align="end" onClose={() => setMore(false)} items={folded.map((l) => ({ label: l.label, href: l.href, onClick: l.onClick }))} />
        )}
      </nav>
      <div ref={acts} className="sk-nav__actions">
        {actions}
        {props.search !== false && !finding && (props.account || props.create) && <IconButton className="sk-nav__find" variant="plain" icon="search" label={tx('search')} onClick={(sf && sf.onOpen) || props.onSearch} />}
        {props.create && <Button variant="ghost" href={props.create.href} onClick={props.create.onClick}>{props.create.label || tx('create')}</Button>}
        {waiting && <span className="sk-nav__account is-waiting" aria-hidden="true"><Skeleton round width="100%" height="100%" /></span>}
        {acct && (
          <button type="button" className="sk-nav__account" aria-label={acct.name ? tx('accountOf', { name: acct.name }) : tx('account')} onClick={acct.onClick}>
            {acctPic.src ? <img src={acctPic.src} alt="" onError={acctPic.fail} /> : <span>{(acct.name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>}
          </button>
        )}
      </div>
    </header>
  );
}
