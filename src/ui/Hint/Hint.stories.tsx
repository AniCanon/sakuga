import type { Story, StoryDefault } from '@ladle/react';
import { IconButton } from '../IconButton/IconButton';
import { Hint, type HintProps } from './Hint';

export default { title: 'Sakuga / Actions / Hint' } satisfies StoryDefault;

const room = { padding: '56px 96px' } as const;

export const Sides: Story = () => (
  <div style={{ ...room, display: 'flex', gap: 96 }}>
    <IconButton icon="type" label="Dialogue" keys="T" hintOpen />
    <IconButton icon="undo" label="Undo" keys="⌘Z" hintSide="bottom" hintOpen />
    <IconButton icon="select" label="Select" keys="V" hintSide="end" hintOpen />
  </div>
);

export const NameOnly: Story = () => (
  <div style={room}>
    <IconButton icon="fit" label="Fit the page" hint hintOpen />
  </div>
);

export const Playground: Story<HintProps> = (args) => (
  <div style={room}>
    <Hint {...args}><IconButton icon="shape-rect" label={args.label} /></Hint>
  </div>
);
Playground.args = { label: 'Panel', keys: 'P', side: 'top', open: true };
