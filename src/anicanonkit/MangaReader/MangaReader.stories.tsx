import type { Story, StoryDefault } from '@ladle/react';
import cover from '@design/blobs/a6c677d20d5362900fb4fc56f7761a27.jpg';
import page3 from '@design/blobs/58712152b2bba652710113a4960adac9.jpg';
import page4 from '@design/blobs/944d9f8fbc4c3282ba308bf4409eae96.jpg';
import page5 from '@design/blobs/a924b4bf4b743d882e42a4c72699080d.jpg';
import { Button } from '../../ui/Button/Button';
import { IconButton } from '../../ui/IconButton/IconButton';
import { MangaReader, type MangaReaderProps, type ReaderAction } from './MangaReader';

export default { title: 'AniCanonKit / Manga / MangaReader' } satisfies StoryDefault;

const art = [page3, page4, page5];
const pages = [{ image: cover, alt: 'The Winter, cover' }, ...Array.from({ length: 14 }, (_, k) => ({ image: art[k % 3] }))];
const issue = { title: 'The Winter', meta: 'Issue 1 · Raul Menezes', series: 'Bad Memories', pages, total: 14,
  next: { title: 'The Winter — Issue 2', meta: 'Bad Memories · 12 pages', image: cover, href: '/bad-memories/issues/issue-2' } };

const desk = { height: 760, display: 'flex' } as const;
const phone = { width: 390, height: 760, display: 'flex' } as const;
const side = { width: 844, height: 390, display: 'flex' } as const;
const actions = <><IconButton variant="plain" hint icon="heart" label="Like" /><IconButton variant="plain" hint icon="bookmark" label="My list" /><IconButton variant="plain" hint icon="share" label="Share" /></>;
const rows: ReaderAction[] = [{ icon: 'heart', label: 'Like', pressed: false }, { icon: 'bookmark', label: 'My list', pressed: true }, { icon: 'share', label: 'Share' }];

/* A desk: the cover alone, one bar under it */
export const Cover: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread /></div>;

export const Spread: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={3} actions={actions} /></div>;

/* The row of pages, grown out of the bar: the open spread in the middle */
export const Pages: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={7} actions={actions} pagesOpen /></div>;

/* Held between two pages: the slider and the row stand at one place, and no page opens on the way */
export const PagesHeld: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={7} actions={actions} pagesOpen pagesForm={{ at: 5.35, from: 4, drag: true }} /></div>;

export const PagesFocused: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={7} pagesOpen pagesForm={{ focus: 3 }} /></div>;

export const PagesRightToLeft: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={7} defaultDirection="rtl" pagesOpen /></div>;

export const RightToLeft: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={3} defaultDirection="rtl" /></div>;

export const ReadingOptions: Story = () => <div style={desk}><MangaReader {...issue} compact={false} defaultPage={3} optionsOpen /></div>;

export const FillWidth: Story = () => <div style={desk}><MangaReader {...issue} compact={false} defaultPage={3} defaultFit="width" /></div>;

export const Zoomed: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={3} zoom={{ scale: 2, x: 0.4, y: 0.35 }} /></div>;

export const AtRest: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={3} chrome={false} /></div>;

/* A phone held upright: one page, a bar at the top and one at the foot */
export const Phone: Story = () => <div style={phone}><MangaReader {...issue} compact spread={false} defaultPage={2} /></div>;

export const PhoneBare: Story = () => <div style={phone}><MangaReader {...issue} compact spread={false} defaultPage={2} chrome={false} /></div>;

export const PhonePages: Story = () => <div style={phone}><MangaReader {...issue} compact spread={false} defaultPage={5} pagesOpen /></div>;

export const PhoneOptions: Story = () => <div style={phone}><MangaReader {...issue} compact spread={false} defaultPage={2} compactActions={rows} optionsOpen /></div>;

/* On its side, two pages and one bar */
export const PhoneSideways: Story = () => <div style={side}><MangaReader {...issue} compact spread defaultPage={3} /></div>;

export const PhoneSidewaysPages: Story = () => <div style={side}><MangaReader {...issue} compact spread defaultPage={7} pagesOpen /></div>;

export const Playground: Story<MangaReaderProps> = (args) => <div style={desk}><MangaReader {...issue} {...args} /></div>;
Playground.args = { defaultDirection: 'ltr', compact: false, spread: true };

/* A page that didn't load keeps its place in the spread */
export const FailedPage: Story = () => <div style={desk}><MangaReader {...issue} pages={pages.map((p, k) => (k === 4 ? { ...p, failed: {} } : p))} compact={false} spread defaultPage={3} /></div>;

const end = (
  <>
    <h2 style={{ margin: 0 }}>The Winter</h2>
    <p style={{ margin: 0 }}>Issue 1 · Raul Menezes</p>
    <div style={{ display: 'flex', gap: 8 }}><Button variant="media-secondary" icon="heart">Like</Button><Button variant="media-secondary" icon="share">Share</Button></div>
  </>
);

/* One more turn after the last page: the issue's end */
export const End: Story = () => <div style={desk}><MangaReader {...issue} end={end} compact={false} spread defaultPage={15} /></div>;

export const PhoneEnd: Story = () => <div style={phone}><MangaReader {...issue} end={end} compact spread={false} defaultPage={15} /></div>;

/* No end of its own: the reader makes one that offers the next issue */
export const ReadNext: Story = () => <div style={desk}><MangaReader {...issue} compact={false} spread defaultPage={15} /></div>;

/* The frames are the Duo in Safari: closed, open upright, open on its side */
const frames: [number, number][] = [[382, 678], [669, 951], [951, 537]];

export const CompactInSafari: Story = () => (
  <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
    {frames.map(([w, h]) => (
      <div key={w} style={{ width: w, height: h }}>
        <MangaReader title="The Winter" series="Bad Memories" pages={pages} total={15} defaultPage={2}
          compactActions={rows} />
      </div>
    ))}
  </div>
);

/* Pages at their own shapes, each whole with nothing beside it: a US comic's, a 4:5 post's, 9:16 and a square. The art is drawn to the
   shape, with a line along its very edge, so a crop or a strip of paper shows */
const sheet = (w: number, h: number, n: number) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="#d33" stroke-width="12"/><text x="50%" y="55%" font-size="${w / 3}" font-family="sans-serif" text-anchor="middle">${n}</text></svg>`);
const shapes: [number, number][] = [[1332, 2048], [1080, 1350], [1080, 1920], [1080, 1080]];
const shaped = ([w, h]: [number, number]) => Array.from({ length: 6 }, (_, k) => ({ image: sheet(w, h, k), ratio: h / w }));

export const OwnShapes: Story = () => (
  <div style={{ display: 'grid', gap: 24 }}>
    {shapes.map((size) => (
      <div key={size.join()} style={desk}><MangaReader title="Lap One" pages={shaped(size)} total={5} compact={false} spread defaultPage={3} chrome={false} /></div>
    ))}
  </div>
);

/* The row of pages at each shape: a page is never set in another's frame */
export const OwnShapesInTheRow: Story = () => (
  <div style={{ display: 'grid', gap: 24 }}>
    {shapes.map((size) => (
      <div key={size.join()} style={desk}><MangaReader title="Lap One" pages={shaped(size)} total={5} compact={false} spread defaultPage={3} pagesOpen /></div>
    ))}
  </div>
);
