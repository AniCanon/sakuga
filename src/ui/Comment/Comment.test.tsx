import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Comment } from './Comment';

afterEach(cleanup);

describe('Comment', () => {
  it('is an article named by who wrote it: the name, when, the words, and a like named for them with the count hidden', () => {
    const onLike = vi.fn();
    const { container } = render(<Comment name="Kiko" time="2 h" text="That toast." likes="1.2K" onLike={onLike} />);
    expect(screen.getByRole('article', { name: 'Comment by Kiko' })).toBeTruthy();
    expect(screen.getByText('2 h')).toBeTruthy();
    expect(screen.getByText('That toast.')).toBeTruthy();
    const like = screen.getByRole('button', { name: 'Like Kiko’s comment' });
    expect(like.getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('.sk-comment__count')!.getAttribute('aria-hidden')).toBe('true');
    fireEvent.click(like);
    expect(onLike).toHaveBeenCalledTimes(1);
  });

  it('a liked comment has its heart pressed, and keeps its name: the pressed state says it is liked', () => {
    render(<Comment name="Kiko" text="That toast." liked onLike={() => {}} />);
    expect(screen.getByRole('button', { name: 'Like Kiko’s comment' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('the heart on your own comment is named for this comment, not for you, and works the same', () => {
    const onLike = vi.fn();
    const { rerender } = render(<Comment name="Aya" own text="Mine." onLike={onLike} />);
    fireEvent.click(screen.getByRole('button', { name: 'Like this comment' }));
    expect(onLike).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Like Aya’s comment' })).toBeNull();
    rerender(<Comment name="Aya" own liked text="Mine." onLike={onLike} />);
    expect(screen.getByRole('button', { name: 'Like this comment' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('clamps long words at four lines with Read more, which shows the rest', () => {
    const { container } = render(<Comment name="Ken" text="A long comment." />);
    const p = container.querySelector('.sk-comment__text') as HTMLElement;
    expect(p.className).toContain('is-clamped');
    expect(p.style.webkitLineClamp).toBe('4');
    Object.defineProperty(p, 'scrollHeight', { configurable: true, value: 200 });
    Object.defineProperty(p, 'clientHeight', { configurable: true, value: 80 });
    cleanup();
    const proto = HTMLElement.prototype;
    const sh = Object.getOwnPropertyDescriptor(proto, 'scrollHeight'), ch = Object.getOwnPropertyDescriptor(proto, 'clientHeight');
    Object.defineProperty(proto, 'scrollHeight', { configurable: true, get: () => 200 });
    Object.defineProperty(proto, 'clientHeight', { configurable: true, get: () => 80 });
    try {
      const again = render(<Comment name="Ken" text="A long comment." />);
      fireEvent.click(screen.getByRole('button', { name: 'Read more' }));
      expect(again.container.querySelector('.sk-comment__text')!.className).not.toContain('is-clamped');
      expect(screen.queryByRole('button', { name: 'Read more' })).toBeNull();
    } finally {
      if (sh) Object.defineProperty(proto, 'scrollHeight', sh); else delete (proto as unknown as Record<string, unknown>).scrollHeight;
      if (ch) Object.defineProperty(proto, 'clientHeight', ch); else delete (proto as unknown as Record<string, unknown>).clientHeight;
    }
  });

  it('lines={0} shows it all', () => {
    const { container } = render(<Comment name="Ken" text="All of it." lines={0} />);
    expect(container.querySelector('.sk-comment__text')!.className).not.toContain('is-clamped');
  });

  it('its ⋯ opens the comment’s own menu', () => {
    const onClick = vi.fn();
    render(<Comment name="Kiko" text="Hi" menu={{ items: [{ label: 'Report', onClick }] }} />);
    const more = screen.getByRole('button', { name: 'More for Kiko’s comment' });
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Report' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('says Posting… while it posts, and that it couldn’t with Try again', () => {
    const onRetry = vi.fn();
    const { rerender, container } = render(<Comment name="Kiko" text="Hi" pending />);
    expect(screen.getByText('Posting…')).toBeTruthy();
    expect(container.firstElementChild!.className).toContain('is-pending');
    expect(screen.queryByRole('button', { name: 'Like Kiko’s comment' })).toBeNull();
    rerender(<Comment name="Kiko" text="Hi" failed={{ onRetry }} />);
    expect(screen.getByText('Couldn’t post it.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('a face that fails to load falls back to the initial', () => {
    const { container } = render(<Comment name="Kiko" image="kiko.jpg" text="Hi" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.sk-cast__initial')!.textContent).toBe('K');
  });

  it('a hidden comment says so to its author above it, with its like and ⋯ kept', () => {
    render(<Comment name="Ji-woo" text="Kiko did it." hidden onLike={() => {}} menu={{ items: [{ label: 'Delete' }] }} />);
    expect(screen.getByText('Only you can see this. The creator hid it.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Like Ji-woo’s comment' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'More for Ji-woo’s comment' })).toBeTruthy();
  });

  it('a hidden comment can say it in words of its own', () => {
    render(<Comment name="Ji-woo" text="Kiko did it." hidden="Só você vê isto." />);
    expect(screen.getByText('Só você vê isto.')).toBeTruthy();
  });

  it('without onLike the likes are only read: no button, a heart and the count, said as words', () => {
    const { container, rerender } = render(<Comment name="Kiko" text="That toast." likes={12} liked />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('12 likes')).toBeTruthy();
    expect(screen.getByText('12').getAttribute('aria-hidden')).toBe('true');
    rerender(<Comment name="Kiko" text="That toast." likes={1} />);
    expect(screen.getByText('1 like')).toBeTruthy();
    rerender(<Comment name="Kiko" text="That toast." likes="1.2K" />);
    expect(screen.getByText('1.2K likes')).toBeTruthy();
    for (const none of [undefined, 0, '0']) {
      rerender(<Comment name="Kiko" text="That toast." likes={none} />);
      expect(container.querySelector('.sk-comment__likes')).toBeNull();
    }
  });
});
