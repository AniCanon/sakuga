import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OptionTiles, type TileOption } from './OptionTiles';

afterEach(cleanup);

const shots: TileOption[] = [{ value: 'Auto', label: 'Auto', icon: 'auto' }, { value: 'Close-up', label: 'Close-up', icon: 'eye' }, { value: 'Medium', label: 'Medium', icon: 'image', disabled: true }, { value: 'Wide', label: 'Wide', icon: 'aspect' }];

function One({ start = 'Close-up', onChange }: { start?: string; onChange?: (v: string) => void }) {
  const [v, set] = useState(start);
  return <OptionTiles label="Shot type" value={v} options={shots} onChange={(x) => { set(x); onChange?.(x); }} help={{ title: 'How close the camera is.', text: 'Examples: close-up, wide.' }} note="Fills the frame with the face." />;
}

describe('OptionTiles', () => {
  it('with one choice is a radio group named by the label’s words alone, each tile a radio, checked when chosen, icons hidden', () => {
    const { container } = render(<One />);
    const g = screen.getByRole('radiogroup', { name: 'Shot type' });
    expect(g.className).toBe('sk-tiles');
    expect(g.style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
    expect(screen.getByRole('radio', { name: 'Close-up', checked: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'About Shot type' })).toBeTruthy();
    container.querySelectorAll('.sk-tile svg').forEach((s) => expect(s.getAttribute('aria-hidden')).toBe('true'));
    expect(screen.getByText('Fills the frame with the face.').className).toBe('sk-field__note');
  });

  it('is one Tab stop, on the chosen tile, else the first', () => {
    render(<><One /><OptionTiles ariaLabel="Angle" value="" options={shots} /></>);
    /* The disabled tile is out of the tab order by being disabled */
    expect(screen.getAllByRole('radio').slice(0, 4).map((r) => ((r as HTMLButtonElement).disabled ? 'off' : r.tabIndex))).toEqual([-1, 0, 'off', -1]);
    expect(screen.getByRole('radiogroup', { name: 'Angle' }).querySelectorAll<HTMLElement>('.sk-tile')[0].tabIndex).toBe(0);
  });

  it('the arrows move to a tile and choose it, skipping a disabled one; Home and End go to either end', () => {
    const changed = vi.fn();
    render(<One onChange={changed} />);
    const close = screen.getByRole('radio', { name: 'Close-up' });
    close.focus();
    fireEvent.keyDown(close, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Wide', checked: true }));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(changed.mock.calls.map((c) => c[0])).toEqual(['Wide', 'Auto', 'Wide']);
  });

  it('with multiple each tile is a toggle button Tab reaches, pressed when chosen', () => {
    const changed = vi.fn();
    render(<OptionTiles label="Effects" multiple value={['Rain']} onChange={changed} options={[{ value: 'Rain', label: 'Rain', icon: 'weather-rain' }, { value: 'Fog', label: 'Fog', icon: 'weather-fog' }]} />);
    expect(screen.getByRole('group', { name: 'Effects' })).toBeTruthy();
    const rain = screen.getByRole('button', { name: 'Rain', pressed: true }), fog = screen.getByRole('button', { name: 'Fog', pressed: false });
    expect([rain.tabIndex, fog.tabIndex]).toEqual([0, 0]);
    fireEvent.click(fog);
    expect(changed).toHaveBeenCalledWith('Fog');
    expect(document.querySelector('.sk-glide')).toBeNull();
  });

  it('large tiles read the badge, the amount and cost with their labels, the description and the footnote, the art hidden', () => {
    render(
      <OptionTiles size="lg" label="Pack" value="bloom" options={[
        { value: 'spark', label: 'Spark', image: 'spark.png', amount: '4,990', description: '$4.99 · never expires' },
        { value: 'bloom', label: 'Bloom', badge: 'Best value', amount: { value: '24,990', mark: <i aria-hidden="true" />, label: 'credits' }, cost: '~10 a second', description: 'For a season', footnote: 'Taxes may apply' },
      ]} />,
    );
    expect(screen.getByRole('radio', { name: /^Bloom\s*, Best value\s*24,990 credits\s*For a season\s*~10 a second\s*Taxes may apply$/ })).toBeTruthy();
    const spark = screen.getByRole('radio', { name: /^Spark/ });
    expect(spark.className).toBe('sk-tile sk-tile--lg has-image');
    expect(spark.querySelector('.sk-tile__art')!.getAttribute('aria-hidden')).toBe('true');
    expect(spark.querySelector('.sk-tile__top')).toBeNull();
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles sk-tiles--lg');
  });

  it('a disabled option dims and cannot be chosen; one column of large tiles sets them as rows', () => {
    const changed = vi.fn();
    render(<OptionTiles size="lg" columns={1} label="Plan" value="creator" onChange={changed} options={[{ value: 'creator', label: 'Creator' }, { value: 'studio', label: 'Studio', disabled: true, badge: 'Coming soon' }]} />);
    const studio = screen.getByRole('radio', { name: /Studio/ }) as HTMLButtonElement;
    expect(studio.disabled).toBe(true);
    fireEvent.click(studio);
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles sk-tiles--lg sk-tiles--rows');
  });

  it('art="fill" marks large tiles for a scene picture across the top, in a grid and in one column; small tiles ignore it', () => {
    const scene = [{ value: 'people', label: 'People', image: 'people.webp', description: 'Human bodies and faces.' }];
    const { rerender } = render(<OptionTiles size="lg" art="fill" label="Who lives in it" value="people" options={scene} />);
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles sk-tiles--lg sk-tiles--fill');
    expect(screen.getByRole('radio', { name: /^People/ }).querySelector('.sk-tile__art')!.getAttribute('aria-hidden')).toBe('true');
    rerender(<OptionTiles size="lg" art="fill" columns={1} label="Who lives in it" value="people" options={scene} />);
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles sk-tiles--lg sk-tiles--rows sk-tiles--fill');
    rerender(<OptionTiles art="fill" label="Who lives in it" value="people" options={scene} />);
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles');
  });

  it('imagePosition sets where the crop holds the picture, and leaves it unset otherwise', () => {
    render(<OptionTiles size="lg" art="fill" label="Who lives in it" value="people" options={[
      { value: 'people', label: 'People', image: 'people.webp' },
      { value: 'creatures', label: 'Creatures', image: 'creatures.webp', imagePosition: '30% 0%' },
    ]} />);
    const img = (name: RegExp) => screen.getByRole('radio', { name }).querySelector('img')!;
    expect(img(/^Creatures/).style.objectPosition).toBe('30% 0%');
    expect(img(/^People/).getAttribute('style')).toBeNull();
  });

  it('large tiles with href or onClick are ways in: a group of links (a button for onClick alone), no chosen state, no value needed', () => {
    const go = vi.fn();
    render(<OptionTiles label="Create in EBA" size="lg" columns={5} options={[
      { value: '', label: 'Episode', icon: 'play', description: 'Widescreen story, scene by scene', href: '/episodes/new' },
      { value: '', label: 'Character', icon: 'users', description: 'A face, a body, outfits, a voice', onClick: go },
    ]} />);
    expect(screen.queryByRole('radiogroup')).toBeNull();
    const g = screen.getByRole('group', { name: 'Create in EBA' });
    expect(g.style.gridTemplateColumns).toBe('repeat(5, minmax(0, 1fr))');
    const ep = within(g).getByRole('link', { name: /^Episode/ });
    expect(ep.getAttribute('href')).toBe('/episodes/new');
    expect(ep.className).toBe('sk-tile sk-tile--lg');
    expect(ep.getAttribute('aria-checked')).toBeNull();
    const ch = within(g).getByRole('button', { name: /^Character/ });
    expect(ch.getAttribute('type')).toBe('button');
    fireEvent.click(ch);
    expect(go).toHaveBeenCalledTimes(1);
    expect(g.querySelectorAll('[role="radio"]')).toHaveLength(0);
  });

  it('as thumb rows, stands a letter in for a missing or broken picture and ticks each chosen row, both hidden from the name', () => {
    const rows: TileOption[] = [{ value: 'coast', label: 'Coast', image: 'coast.png', placeholder: 'C', description: 'Opened 26 Jan' }, { value: 'hills', label: 'Hills', placeholder: 'H' }];
    const { rerender } = render(<OptionTiles size="lg" art="thumb" ariaLabel="Album" value="hills" options={rows} />);
    const g = screen.getByRole('radiogroup', { name: 'Album' });
    expect(g.className).toBe('sk-tiles sk-tiles--lg sk-tiles--thumb');
    expect(g.style.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))');
    const coast = screen.getByRole('radio', { name: /^Coast\s*Opened 26 Jan$/ }), hills = screen.getByRole('radio', { name: 'Hills', checked: true });
    expect(hills.querySelector('.sk-tile__thumb')!.textContent).toBe('H');
    expect([coast, hills].map((r) => r.querySelectorAll('.sk-tile__tick svg').length)).toEqual([0, 1]);
    expect(coast.querySelector('.sk-tile__thumb')!.textContent).toBe('');
    fireEvent.error(coast.querySelector('img')!);
    expect(coast.querySelector('.sk-tile__thumb')!.textContent).toBe('C');
    rerender(<OptionTiles size="lg" art="thumb" ariaLabel="Albums" multiple value={['coast', 'hills']} options={rows} />);
    expect(screen.getAllByRole('button', { pressed: true }).map((r) => r.querySelectorAll('.sk-tile__tick svg').length)).toEqual([1, 1]);
  });

  it('is described by describedBy, and a badge is read once after the title', () => {
    render(<OptionTiles size="lg" label="Plan" describedBy="plan-note" value="creator" options={[{ value: 'creator', label: 'Creator', badge: 'Popular' }]} />);
    expect(screen.getByRole('radiogroup').getAttribute('aria-describedby')).toBe('plan-note');
    const tile = screen.getByRole('radio', { name: /^Creator\s*, Popular$/ });
    expect(tile.querySelector('.sk-tile__top [aria-hidden="true"]')!.textContent).toBe('Popular');
  });

  it('draws an option\'s art in place of its icon, hidden, so the picture is the choice', () => {
    render(<OptionTiles label="Balloon" value="speech" options={[{ value: 'speech', label: 'Speech', icon: 'comment', art: <svg data-testid="art" /> }]} />);
    const tile = screen.getByRole('radio', { name: 'Speech' });
    expect(tile.querySelector('.sk-tile__pic')!.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelector('.sk-tile__pic [data-testid="art"]')).not.toBeNull();
    expect(tile.querySelector('svg.sk-icon, use')).toBeNull();
  });

  it('as a tool\'s menu is a menu of radios: the arrows move along it, a choice closes it, and Escape closes it', () => {
    const onChange = vi.fn(), onClose = vi.fn();
    const kinds: TileOption[] = [{ value: 'speech', label: 'Speech', icon: 'comment' }, { value: 'shout', label: 'Shout', icon: 'shape-free' }, { value: 'thought', label: 'Thought', icon: 'shape-circle' }];
    render(<OptionTiles menu label="Balloon kind" value="shout" options={kinds} onChange={onChange} onClose={onClose} />);
    const menu = screen.getByRole('menu', { name: 'Balloon kind' });
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items.map((i) => i.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(items.map((i) => i.tabIndex)).toEqual([-1, 0, -1]);
    items[1].focus();
    fireEvent.keyDown(items[1], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.click(items[2]);
    expect(onChange).toHaveBeenCalledWith('thought');
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(items[2], { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('as a tool\'s menu is one surface of its own: the popover is the menu, and a press outside closes it', () => {
    const onClose = vi.fn();
    render(<OptionTiles menu label="Balloon kind" value="speech" options={[{ value: 'speech', label: 'Speech', icon: 'comment' }]} onClose={onClose} />);
    const menu = screen.getByRole('menu', { name: 'Balloon kind' });
    expect(menu.classList.contains('sk-popover')).toBe(true);
    expect(menu.querySelectorAll('.sk-popover, [role="menu"]').length).toBe(0);
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalled();
  });
});


describe('OptionTiles rows with a value at the end', () => {
  it('lays one to a line, reads the replaced value with its words, and keeps a hidden name', () => {
    const onChange = vi.fn();
    render(<OptionTiles size="lg" ariaLabel="Sizes" value="a" onChange={onChange} options={[
      { value: 'a', label: 'Small', amount: '1,000', end: '8', endWas: '10', endWasLabel: 'instead of' },
      { value: 'b', label: 'Large', labelHidden: true, amount: '5,000', description: 'Enough for more', end: '30' },
    ]} />);
    expect(screen.getByRole('radiogroup').className).toContain('sk-tiles--ends');
    expect(screen.getByRole('radio', { name: /Small.*1,000.*instead of 10.*8/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Large/ }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('leaves a replaced value unread when nothing says it was replaced', () => {
    render(<OptionTiles size="lg" ariaLabel="Packs" value="a" options={[{ value: 'a', label: 'Small', end: '8', endWas: '10' }]} />);
    expect(screen.getByRole('radio').querySelector('.sk-tile__was')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('reads the note once after the current value, below both values when one was replaced', () => {
    const onChange = vi.fn();
    render(<OptionTiles size="lg" ariaLabel="Print size" value="large" onChange={onChange} options={[
      { value: 'small', label: 'Small', end: '€12', endNote: 'about £10' },
      { value: 'large', label: 'Large', endWas: '€25', endWasLabel: 'instead of', end: '€20', endNote: 'about £16' },
      { value: 'wide', label: 'Wide', endWas: '€40', end: '€30', endNote: 'about £24', disabled: true },
    ]} />);
    const large = screen.getByRole('radio', { name: /^Large\s*instead of €25\s*€20\s*about £16$/, checked: true });
    const end = large.querySelector('.sk-tile__end')!;
    expect(end.querySelector('s')?.textContent).toBe('€25');
    expect(end.lastElementChild).toBe(within(large).getByText('about £16'));
    fireEvent.click(screen.getByRole('radio', { name: /^Wide\s*€30\s*about £24$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /^Small\s*€12\s*about £10$/ }));
    expect(onChange.mock.calls).toEqual([['small']]);
  });

  it('adds nothing to a neighbour without a note or to a row without its own end', () => {
    const plain = { value: 'a', label: 'Small', end: '€12' };
    const { rerender } = render(<OptionTiles size="lg" ariaLabel="Print size" options={[plain]} />);
    const before = screen.getByRole('radio').outerHTML;
    rerender(<OptionTiles size="lg" ariaLabel="Print size" options={[
      plain,
      { value: 'b', label: 'Large', end: '€20', endNote: 'about £16' },
      { value: 'c', label: 'Wide', endNote: 'No value' },
    ]} />);
    expect(screen.getByRole('radio', { name: /^Small\s*€12$/ }).outerHTML).toBe(before);
    expect(screen.getByRole('radio', { name: 'Wide' }).querySelector('.sk-tile__end')).toBeNull();
    expect(screen.queryByText('No value')).toBeNull();
  });

  it('does not switch large cards to rows for a note alone, and ignores both fields on small tiles', () => {
    const option = { value: 'a', label: 'Small', endNote: 'about £10' };
    const { rerender } = render(<OptionTiles size="lg" ariaLabel="Print size" options={[option]} />);
    expect(screen.getByRole('radiogroup').className).toBe('sk-tiles sk-tiles--lg');
    expect(screen.queryByText('about £10')).toBeNull();
    rerender(<OptionTiles ariaLabel="Print size" options={[{ ...option, end: '€12' }]} />);
    expect(screen.getByRole('radio', { name: 'Small' }).textContent).toBe('Small');
  });
});
