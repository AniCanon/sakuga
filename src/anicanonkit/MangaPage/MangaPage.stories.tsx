import type { Story, StoryDefault } from '@ladle/react';
import page3 from '@design/blobs/58712152b2bba652710113a4960adac9.jpg';
import page4 from '@design/blobs/944d9f8fbc4c3282ba308bf4409eae96.jpg';
import { IconButton } from '../../ui/IconButton/IconButton';
import { MangaPage, type MangaFrame, type MangaPageProps } from './MangaPage';

export default { title: 'AniCanonKit / Manga / MangaPage' } satisfies StoryDefault;

const row = { display: 'flex', gap: 20, alignItems: 'flex-start' } as const;
const frames: MangaFrame[] = [
  { x: 4, y: 4, w: 92, h: 30, number: '6.1' },
  { x: 4, y: 36, w: 44, h: 28, number: '6.2', state: 'drawing' },
  { x: 52, y: 36, w: 44, h: 28, number: '6.3', state: 'waiting' },
  { x: 4, y: 66, w: 92, h: 30, number: '6.4' },
];

export const Drawn: Story = () => <MangaPage image={page3} label="Page 3" title="3 · Bruce" meta="Lettered" />;

export const Selected: Story = () => <MangaPage image={page3} label="Page 3" title="3 · Bruce" meta="Lettered" selected />;

export const LaidOut: Story = () => <MangaPage frames={frames} numbers label="Page 6, drawing" title="6" meta="Drawing · 1 of 4" />;

export const Selection: Story = () => <MangaPage image={page4} label="Page 4" width={160} selection={{ x: 4, y: 36, w: 44, h: 28 }} selectionLabel="Panel 4.2 selected" />;

export const Mask: Story = () => <MangaPage image={page4} label="Page 4" width={160} mask={{ x: 52, y: 36, w: 44, h: 28 }} maskLabel="Panel 4.3, to redraw" />;

export const Blank: Story = () => <MangaPage blank label="Back cover, not made" title="Back" meta="Not made" />;

export const Spread: Story = () => (
  <div style={row}>
    <MangaPage image={page3} label="Page 3" title="3 · Bruce" meta="Lettered" />
    <MangaPage image={page4} label="Page 4" title="4 · First snow" meta="Drawn" align="end">
      <span slot="action"><IconButton variant="plain" icon="more" label="Page 4 menu" /></span>
    </MangaPage>
  </div>
);

export const Failed: Story = () => (
  <MangaPage width={200} numbers label="Page 6" frames={[{ x: 4, y: 4, w: 92, h: 44, number: '6.1' }, { x: 4, y: 52, w: 44, h: 44, number: '6.2', state: 'failed' }, { x: 52, y: 52, w: 44, h: 44, number: '6.3', state: 'drawing' }]} />
);

export const Markers: Story = () => (
  <MangaPage image={page4} width={200} label="Page 4" markers={[
    { x: 12, y: 18, tone: 'warning', label: 'Panel 4.1: the scarf changed colour', short: '4.1' },
    { x: 60, y: 46, tone: 'motion', label: 'Panel 4.3 moves for 5 seconds', short: 'Moves · 5 s' },
    { x: 20, y: 80, tone: 'moment', label: 'Panel 4.4 has its own story moment', short: '4.4' },
  ]} />
);

export const Proposal: Story = () => (
  <MangaPage width={200} label="Page 7" frames={[{ x: 4, y: 4, w: 92, h: 92 }]} proposal={[{ x: 4, y: 4, w: 92, h: 30, number: '1' }, { x: 4, y: 38, w: 44, h: 58, number: '2' }, { x: 52, y: 38, w: 44, h: 58, number: '3' }]} />
);

export const Shapes: Story = () => (
  <MangaPage width={200} numbers label="Page 8" frames={[
    { points: [{ x: 4, y: 4 }, { x: 96, y: 4 }, { x: 96, y: 36 }, { x: 4, y: 48 }], number: '8.1' },
    { points: [{ x: 4, y: 52 }, { x: 96, y: 40 }, { x: 96, y: 96 }, { x: 4, y: 96 }], number: '8.2' },
    { x: 60, y: 60, w: 30, h: 24, inset: true, number: '8.3' },
  ]} />
);

const tiers = [{ x: 9, y: 6.4, w: 82, h: 30.6, number: '5.1' }, { x: 9, y: 40.7, w: 82, h: 26.6, number: '5.2' }, { x: 9, y: 71, w: 25, h: 22.6, number: '5.3' }, { x: 37.5, y: 71, w: 25, h: 22.6, number: '5.4' }, { x: 66, y: 71, w: 25, h: 22.6, number: '5.5' }];

export const FromTemplate: Story = () => (
  <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', padding: '0 0 40px 32px' }}>
    <MangaPage width={240} numbers label="Page 5" frames={tiers} margins={{ x: 9, y: 6.36 }}
      measures={[{ x: 4.5, y: 50, text: '130 px', label: 'Margin 130 px' }, { x: 50, y: 38.85, text: '51 px', label: 'Gutter 51 px' }]} tag="Preview · Place, then people" />
    <MangaPage width={240} numbers label="Page 5" frames={[{ ...tiers[0], h: 37.6 }, { ...tiers[1], y: 47.7, h: 19.6 }, ...tiers.slice(2)]}
      selection={{ x: 9, y: 6.4, w: 82, h: 37.6 }} selectionLabel="Panel 5.1 selected" measures={[{ x: 50, y: 45.85, text: '51 px', label: 'Gutter 51 px' }]} tag="Custom · gutters kept" />
  </div>
);

export const Playground: Story<MangaPageProps> = (args) => <MangaPage {...args} />;
Playground.args = { width: 120, frames, numbers: true, label: 'Page 6', title: '6', meta: 'Drawing · 1 of 4', selected: false, blank: false };
