import { useState } from 'react';
import type { Story, StoryDefault } from '@ladle/react';
import { TemplateTiles, type PageTemplate, type TemplateTilesProps } from './TemplateTiles';

export default { title: 'AniCanonKit / Manga / TemplateTiles' } satisfies StoryDefault;

const templates: PageTemplate[] = [
  { value: 'grid', label: 'Four-panel grid', frames: [{ x: 4, y: 4, w: 44, h: 44 }, { x: 52, y: 4, w: 44, h: 44 }, { x: 4, y: 52, w: 44, h: 44 }, { x: 52, y: 52, w: 44, h: 44 }] },
  { value: 'splash', label: 'Splash', frames: [{ x: 4, y: 4, w: 92, h: 92 }], focus: 0 },
  { value: 'tiers', label: 'Three tiers', frames: [{ x: 4, y: 4, w: 92, h: 28 }, { x: 4, y: 36, w: 92, h: 28 }, { x: 4, y: 68, w: 92, h: 28 }], focus: 1 },
  { value: 'slant', label: 'Slanted', frames: [{ points: [{ x: 4, y: 4 }, { x: 96, y: 4 }, { x: 96, y: 40 }, { x: 4, y: 56 }] }, { points: [{ x: 4, y: 60 }, { x: 96, y: 44 }, { x: 96, y: 96 }, { x: 4, y: 96 }] }] },
  { value: 'inset', label: 'Inset', frames: [{ x: 4, y: 4, w: 92, h: 92 }, { x: 56, y: 56, w: 36, h: 36, inset: true }], focus: 0 },
];

export const Choose: Story = () => {
  const [value, setValue] = useState('grid');
  return <div style={{ width: 280 }}><TemplateTiles templates={templates} value={value} onChange={setValue} columns={3} save={{ label: 'Save this page' }} /></div>;
};

export const RightToLeft: Story = () => <div style={{ width: 280 }}><TemplateTiles templates={templates} value="slant" columns={3} dir="rtl" /></div>;

const yours = (open?: boolean): PageTemplate[] => templates.slice(0, 3).map((t, i) => i === 1 ? {
  ...t, value: 'back', label: 'Back and forth', menu: { open, items: [{ label: 'Rename', icon: 'edit' }, { label: 'Remove', icon: 'trash', tone: 'danger', separated: true }] },
} : t);

export const Yours: Story = () => <div style={{ width: 280 }}><TemplateTiles templates={yours()} value="grid" columns={3} /></div>;

export const YoursMenuOpen: Story = () => <div style={{ width: 280, paddingBottom: 120 }}><TemplateTiles templates={yours(true)} value="grid" columns={3} /></div>;

export const Playground: Story<TemplateTilesProps> = (args) => <div style={{ width: 280 }}><TemplateTiles {...args} /></div>;
Playground.args = { templates, value: 'grid', columns: 3 };
