import type { Story, StoryDefault } from '@ladle/react';
import { useState } from 'react';
import { OptionTiles, type OptionTilesProps, type TileOption } from './OptionTiles';

export default { title: 'Sakuga / Actions / OptionTiles' } satisfies StoryDefault;

const shots: TileOption[] = [{ value: 'Auto', label: 'Auto', icon: 'auto' }, { value: 'Extreme', label: 'Extreme', icon: 'crop' }, { value: 'Close-up', label: 'Close-up', icon: 'eye' }, { value: 'Med close', label: 'Med close', icon: 'you' }, { value: 'Medium', label: 'Medium', icon: 'image' }, { value: 'Full', label: 'Full', icon: 'shape-rect' }, { value: 'Wide', label: 'Wide', icon: 'aspect' }, { value: 'Ext wide', label: 'Ext wide', icon: 'fullscreen' }];
const help = { title: 'Defines how much of the subject and environment is visible.', text: 'Examples: close-up for emotion, medium shot for dialogue, wide shot for location context.' };
const ways: TileOption[] = [
  { value: 'prompt', label: 'From words', icon: 'document', description: 'Describe the look and we draw it.', cost: '~10 a second', footnote: 'Best for a first idea' },
  { value: 'photo', label: 'From a photo', icon: 'image', description: 'Start from a picture you have.', cost: '~12 a second', badge: 'New' },
  { value: 'sheet', label: 'From a sheet', icon: 'collection', description: 'A character sheet you drew.', disabled: true, badge: 'Coming soon' },
];
/* A flat stand-in scene, wider than 3:2, so the story shows the crop */
const scene = (sky: string, ground: string) => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="' + sky + '"/><rect y="130" width="400" height="70" fill="' + ground + '"/><circle cx="200" cy="100" r="40" fill="#fff"/></svg>');
const scenes: TileOption[] = [
  { value: 'people', label: 'People', image: scene('#4a6fa5', '#2e3b4e'), description: 'Human bodies and faces.' },
  { value: 'animal', label: 'Animal people', image: scene('#a5674a', '#4e382e'), description: 'Animals who walk and talk like people.' },
  { value: 'creatures', label: 'Creatures', image: scene('#4aa57a', '#2e4e3d'), description: 'Bodies neither human nor animal-people.' },
];

function One(props: Omit<OptionTilesProps, 'value' | 'onChange'> & { start: string }) {
  const [v, set] = useState(props.start);
  return <OptionTiles {...props} value={v} onChange={(x) => set(x === v ? 'Auto' : x)} />;
}

export const Single: Story = () => <div style={{ maxWidth: 360 }}><One label="Shot type" start="Close-up" options={shots} help={help} note="Fills the frame with the face: for emotion." /></div>;

export const HelpOpen: Story = () => <div style={{ maxWidth: 360, padding: '120px 0 0 120px' }}><One label="Shot type" start="Wide" options={shots} help={help} helpOpen /></div>;

export const Multiple: Story = () => {
  const [v, set] = useState(['Rain']);
  return (
    <div style={{ maxWidth: 360 }}>
      <OptionTiles label="Effects" multiple columns={3} value={v} onChange={(x) => set(v.includes(x) ? v.filter((y) => y !== x) : [...v, x])}
        options={[{ value: 'Rain', label: 'Rain', icon: 'weather-rain' }, { value: 'Fog', label: 'Fog', icon: 'weather-fog' }, { value: 'Sparks', label: 'Sparks', icon: 'bolt' }]} />
    </div>
  );
};

export const Large: Story = () => <div style={{ maxWidth: 720 }}><One label="How to make it" size="lg" start="prompt" options={ways} /></div>;

export const LargeRows: Story = () => <div style={{ maxWidth: 360 }}><One label="How to make it" size="lg" columns={1} start="photo" options={ways} /></div>;

const printSizes: TileOption[] = [
  { value: 'mini', label: 'Mini', image: scenes[0].image, amount: '8 × 10 cm', end: '€8' },
  { value: 'small', label: 'Small', image: scenes[1].image, amount: '10 × 15 cm', end: '€12', endNote: 'about £10' },
  { value: 'large', label: 'Large', image: scenes[2].image, amount: '20 × 30 cm', endWas: '€25', endWasLabel: 'instead of', end: '€20', endNote: 'about £16' },
  { value: 'wide', label: 'Panorama', image: scenes[0].image, amount: '30 × 90 cm', end: '€125', endNote: 'about £100.50', disabled: true },
];

/* The first row shares the 16 px value size. Only the third needs all three lines (76 px). */
export const EndNote: Story = () => (
  <div style={{ maxWidth: 360 }}>
    <One size="lg" ariaLabel="Print size" start="large" options={printSizes} />
  </div>
);

/* The same rows without notes keep their 14 px values and 12 px struck-through text. */
export const WithoutEndNotes: Story = () => (
  <div style={{ maxWidth: 360 }}>
    <One size="lg" ariaLabel="Print size" start="large" options={printSizes.map(({ endNote, ...row }) => row)} />
  </div>
);

export const LargeFill: Story = () => <div style={{ maxWidth: 720 }}><One label="Who lives in it" size="lg" art="fill" start="people" options={scenes} /></div>;

export const LargeFillRows: Story = () => <div style={{ maxWidth: 360 }}><One label="Who lives in it" size="lg" art="fill" columns={1} start="people" options={scenes} /></div>;

const albums: TileOption[] = [
  { value: 'coast', label: 'Coast', image: scene('#4a6fa5', '#2e3b4e'), description: 'Last opened on 26 Jan' },
  { value: 'hills', label: 'Hills', image: scene('#a5674a', '#4e382e'), description: 'Last opened on 12 Jan' },
  { value: 'islands', label: 'The Long Way Round the Northern Islands', placeholder: 'T', description: 'Last opened on 3 Nov' },
];

export const LargeThumb: Story = () => <div style={{ maxWidth: 512 }}><One ariaLabel="Album" size="lg" art="thumb" start="islands" options={albums} /></div>;

/* Two at most: with two chosen, the others wait until one is unticked */
export const LargeThumbMultiple: Story = () => {
  const [v, set] = useState(['coast', 'hills']);
  return (
    <div style={{ maxWidth: 512 }}>
      <OptionTiles ariaLabel="Albums" size="lg" art="thumb" multiple value={v} onChange={(x) => set(v.includes(x) ? v.filter((y) => y !== x) : [...v, x])}
        options={albums.map((a) => ({ ...a, disabled: v.length === 2 && !v.includes(a.value) }))} />
    </div>
  );
};

const create: TileOption[] = [
  { value: 'episode', label: 'Episode', icon: 'play', description: 'Widescreen story, scene by scene', href: '#episode' },
  { value: 'short', label: 'Short', icon: 'video', description: 'Vertical, under a minute', href: '#short' },
  { value: 'manga', label: 'Manga issue', icon: 'pages', description: 'Pages and panels from a script', href: '#pages' },
  { value: 'character', label: 'Character', icon: 'users', description: 'A face, a body, outfits, a voice', href: '#character' },
  { value: 'place', label: 'Place', icon: 'place', description: 'A location your scenes can use', href: '#place' },
];

export const WaysIn: Story = () => <div style={{ maxWidth: 1112 }}><OptionTiles label="Create in EBA" size="lg" columns={5} options={create} /></div>;

const balloon = (d: string) => <svg viewBox="0 0 32 24" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={d} /></svg>;
const kinds: TileOption[] = [
  { value: 'speech', label: 'Speech', icon: 'comment' },
  { value: 'thought', label: 'Thought', icon: 'shape-circle' },
  { value: 'shout', label: 'Shout', icon: 'shape-free' },
  { value: 'whisper', label: 'Whisper', icon: 'line-dotted' },
];

export const Pictures: Story = () => (
  <div style={{ maxWidth: 360 }}>
    <One label="Line" start="solid" options={[
      { value: 'solid', label: 'Solid', art: balloon('M2 12h28') },
      { value: 'dashed', label: 'Dashed', art: <svg viewBox="0 0 32 24" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3"><path d="M2 12h28" /></svg> },
      { value: 'dotted', label: 'Dotted', art: <svg viewBox="0 0 32 24" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1 3" strokeLinecap="round"><path d="M2 12h28" /></svg> },
    ]} columns={3} />
  </div>
);

/* One name takes two lines: every picture still starts level at the top of the row */
export const PicturesLongName: Story = () => (
  <div style={{ maxWidth: 300 }}>
    <One label="Line" start="solid" options={[
      { value: 'solid', label: 'Solid', art: balloon('M2 12h28') },
      { value: 'double', label: 'Double with a gap', art: balloon('M2 9h28M2 15h28') },
      { value: 'wave', label: 'Wave', art: balloon('M2 12q7-10 14 0t14 0') },
    ]} columns={3} />
  </div>
);

export const Menu: Story = () => {
  const [value, setValue] = useState('speech');
  /* Its own anchored surface: it drops under the relative box that holds its button */
  return (
    <div style={{ position: 'relative', width: 40, height: 40, marginBottom: 120 }}>
      <OptionTiles menu label="Balloon kind" value={value} options={kinds} onChange={setValue} />
    </div>
  );
};

export const Playground: Story<OptionTilesProps> = (args) => <div style={{ maxWidth: 360 }}><OptionTiles {...args} options={shots} /></div>;
Playground.args = { label: 'Shot type', value: 'Medium', columns: 4, note: 'A waist-up shot: for dialogue.' };
