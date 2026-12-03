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

  it('Cmd or Ctrl and Enter posts too; Enter alone does not', () => {
    const onSubmit = vi.fn();
    render(<CommentField onSubmit={onSubmit} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' });
    fireEvent.change(field, { target: { value: 'Hi' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledWith('Hi');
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
