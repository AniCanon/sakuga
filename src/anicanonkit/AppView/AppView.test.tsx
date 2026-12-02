import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AppView } from './AppView';

afterEach(cleanup);

describe('AppView', () => {
  it('is a region named by its title, with Open in AniCanon a link that says which', () => {
    render(<AppView eyebrow="EBA · Season 1 · Episode 3" title="The Drain" href="https://anicanon.app/eba">Body</AppView>);
    expect(screen.getByRole('region', { name: 'The Drain' })).toBeTruthy();
    const open = screen.getByRole('link', { name: 'Open in AniCanon, The Drain' });
    expect(open.getAttribute('href')).toBe('https://anicanon.app/eba');
    expect(open.textContent).toBe('Open in AniCanon');
    expect(screen.getByText('EBA · Season 1 · Episode 3')).toBeTruthy();
  });

  it('takes its own name and Open label when given', () => {
    render(<AppView title="The Drain" label="Episode 3" href="#x" openLabel="See it in AniCanon">Body</AppView>);
    expect(screen.getByRole('region', { name: 'Episode 3' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See it in AniCanon' })).toBeTruthy();
  });

  it('is busy while it loads', () => {
    render(<AppView title="The Drain" busy>Body</AppView>);
    expect(screen.getByRole('region').getAttribute('aria-busy')).toBe('true');
  });

  it('keeps at most two actions, after the body, with the note', () => {
    render(
      <AppView title="The Drain" note="Balance after: 1,240" actions={[<button key="a">Start</button>, <button key="b">Cancel</button>, <button key="c">Third</button>]}>
        <p>Body</p>
      </AppView>,
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Start', 'Cancel']);
    expect(screen.getByText('Balance after: 1,240')).toBeTruthy();
    const region = screen.getByRole('region');
    expect(region.textContent!.indexOf('Body')).toBeLessThan(region.textContent!.indexOf('Start'));
  });

  it('has no header without names or a link, and a border when the host asks', () => {
    const { container } = render(<AppView border>Body</AppView>);
    expect(container.querySelector('header')).toBeNull();
    expect(container.querySelector('.sk-appview--border')).toBeTruthy();
  });
});
