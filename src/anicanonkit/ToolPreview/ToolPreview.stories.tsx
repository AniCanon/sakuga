import type { Story, StoryDefault } from '@ladle/react';
import { ToolPreview, type ToolPreviewProps } from './ToolPreview';

export default { title: 'AniCanonKit / Manga / ToolPreview' } satisfies StoryDefault;

const page = { position: 'relative', width: 280, height: 396, background: 'var(--sk-paper, #fff)', borderRadius: 4 } as const;

export const Panel: Story = () => <div style={page}><ToolPreview box={{ x: 8, y: 40, w: 44, h: 28 }} label="New panel 6.3 · 44 × 28%" /></div>;

export const Tail: Story = () => <div style={page}><ToolPreview line={{ from: { x: 30, y: 30 }, to: { x: 62, y: 58 } }} label="Drag the tail to whoever speaks" /></div>;

export const Playground: Story<ToolPreviewProps> = (args) => <div style={page}><ToolPreview {...args} /></div>;
Playground.args = { box: { x: 10, y: 10, w: 50, h: 30 }, label: 'New panel' };
