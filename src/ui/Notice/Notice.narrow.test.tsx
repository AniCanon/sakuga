import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '../Button/Button';
import { Notice } from './Notice';

afterEach(cleanup);

/* jsdom lays nothing out, so the wrap is checked as the CSS contract it rests on */
describe('Notice 1.2, narrow', () => {
  it('puts the words and the action in one wrapping row, words first, so the action follows them in reading and Tab order', () => {
    const { container } = render(
      <Notice tone="attention" title="The price didn’t load" text="Edit panel waits for it.">
        <Button size="sm" variant="secondary">Load the price again</Button>
      </Notice>,
    );
    const main = container.querySelector('.sk-notice > .sk-notice__main')!;
    expect([...main.children].map((c) => c.className)).toEqual(['sk-notice__body', 'sk-notice__action']);
    expect(main.querySelector('.sk-notice__action')!.contains(screen.getByRole('button', { name: 'Load the price again' }))).toBe(true);
  });

  it('with no action, the row holds the words alone', () => {
    const { container } = render(<Notice title="Build changed." text="New looks use it." />);
    expect(container.querySelector('.sk-notice__main')!.children).toHaveLength(1);
    expect(container.querySelector('.sk-notice__action')).toBeNull();
  });

  it('wraps the action under the words once they would fall below notice-body-min-width', () => {
    const css = readFileSync('src/ui/Notice/Notice.css', 'utf8').replace(/\s+/g, '');
    expect(css).toContain('--notice-body-min-width:calc(var(--space-base)*56)');
    expect(css).toMatch(/\.sk-notice__main\{[^}]*flex-wrap:wrap/);
    expect(css).toMatch(/\.sk-notice__body\{[^}]*flex:11var\(--notice-body-min-width\)/);
  });
});
