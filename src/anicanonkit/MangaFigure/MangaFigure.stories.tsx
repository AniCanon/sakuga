import type { Story, StoryDefault } from '@ladle/react';
import page5 from '@design/blobs/a924b4bf4b743d882e42a4c72699080d.jpg';
import { MangaFigure, type MangaFigureProps } from './MangaFigure';

export default { title: 'AniCanonKit / Manga / MangaFigure' } satisfies StoryDefault;

const page = { position: 'relative', width: 280, height: 396, background: 'var(--sk-paper, #fff)', borderRadius: 4, overflow: 'hidden' } as const;

export const Free: Story = () => <div style={page}><MangaFigure image={page5} box={{ x: 30, y: 20, w: 40, h: 60 }} /></div>;

export const OutOfAPanel: Story = () => <div style={page}><MangaFigure image={page5} box={{ x: 30, y: 20, w: 40, h: 60 }} panel={{ x: 4, y: 40, w: 92, h: 56 }} selected /></div>;

export const Playground: Story<MangaFigureProps> = (args) => <div style={page}><MangaFigure {...args} /></div>;
Playground.args = { image: page5, box: { x: 20, y: 20, w: 40, h: 60 }, rotate: 0, flip: false, selected: true };
