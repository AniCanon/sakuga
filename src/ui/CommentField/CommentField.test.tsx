import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommentField } from './CommentField';

afterEach(cleanup);

describe('CommentField', () => {
  it('a field named by its placeholder; Post shows once there are words and sends them trimmed, then empties', () => {
    const onSubmit = vi.fn();
    render(<CommentField name="Kiko" onSubmit={onSubmit} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' }) as HTMLTextAreaElement;
    expect(screen.queryByRole('button', { name: 'Post' })).toBeNull();
    fireEvent.change(field, { target: { value: '  That toast.  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));
    expect(onSubmit).toHaveBeenCalledWith('That toast.');
    expect(field.value).toBe('');
  });

  it('Return posts, and so does Cmd or Ctrl and Return; Shift and Return is left to make a new line', () => {
    const onSubmit = vi.fn();
    render(<CommentField onSubmit={onSubmit} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' }) as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Hi' } });
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
    expect(onSubmit).toHaveBeenCalledWith('Hi');
    fireEvent.change(field, { target: { value: 'Again' } });
    fireEvent.keyDown(field, { key: 'Enter', metaKey: true });
    expect(onSubmit).toHaveBeenLastCalledWith('Again');
    fireEvent.change(field, { target: { value: 'Once more' } });
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true });
    expect(onSubmit).toHaveBeenLastCalledWith('Once more');
  });

  it('Return never posts while an input method is still composing the words, and an empty field posts nothing', () => {
    const onSubmit = vi.fn();
    render(<CommentField onSubmit={onSubmit} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' });
    fireEvent.change(field, { target: { value: 'にほん' } });
    expect(fireEvent.keyDown(field, { key: 'Enter', isComposing: true })).toBe(true);
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: '   ' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('says nothing under the field about which keys post', () => {
    const { container } = render(<CommentField value="Hi" onSubmit={() => {}} />);
    const box = container.querySelector('.sk-cfield__box')!;
    expect([...box.children].map((el) => el.tagName === 'TEXTAREA' ? 'field' : el.className)).toEqual(['field', 'sk-cfield__acts']);
  });

  it('Cancel empties the field and calls onCancel', () => {
    const onCancel = vi.fn();
    render(<CommentField value="Draft" onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('');
  });

  it('signed out asks them to sign in, with no field', () => {
    const onSignIn = vi.fn();
    render(<CommentField signedOut={{ onSignIn }} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Sign in to comment')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onSignIn).toHaveBeenCalled();
  });

  it('off says why comments are closed, and nothing can be written', () => {
    render(<CommentField off="Comments are off for this episode" />);
    expect(screen.getByText('Comments are off for this episode')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
