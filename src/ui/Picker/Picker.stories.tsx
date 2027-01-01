import type { Story, StoryDefault } from '@ladle/react';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Picker, type PickerProps } from './Picker';

export default { title: 'Sakuga / Containers / Picker' } satisfies StoryDefault;

/* An anchored picker drops under what opened it (the relative box), so each story leaves it room below */
const room = { minHeight: 380 } as const;
const stage = { position: 'relative', width: 340 } as const;

const cast: PickerProps['groups'] = [
  { title: 'Matches', options: [{ label: 'Kiko', hint: 'E.R.A. · at Sé station', initial: 'K' }, { label: 'Ken', hint: 'Heros', initial: 'K' }] },
  { title: 'Already at Sé station', options: [{ label: 'Smith', hint: 'At Sé station', initial: 'S', selected: true }] },
];

function Opened({ label, ...rest }: Omit<PickerProps, 'open' | 'onClose'> & { label: string }) {
  const [open, set] = useState(true);
  return (
    <div style={room}><div style={stage}>
      <Button variant="secondary" size="sm" icon="plus" aria-expanded={open ? 'true' : 'false'} onClick={() => set(!open)}>{label}</Button>
      <Picker {...rest} label={label} open={open} />
    </div></div>
  );
}

export const WithSearch: Story = () => <Opened label="Add someone at Sé station" search={{ defaultValue: 'K' }} groups={cast} />;

export const Options: Story = () => (
  <Opened label="Weather" groups={[{ options: [{ label: 'Clear', icon: 'weather-clear', selected: true }, { label: 'Rain', icon: 'weather-rain', hint: 'Light' }, { label: 'Storm', icon: 'weather-storm', dim: true, hint: 'Not in this season' }] }]} />
);

/* A picture the product draws in an option's slot: an app passes its own */
export const Media: Story = () => (
  <Opened label="Kind of event" groups={[{ options: [{ label: 'Twist', media: <Icon name="bolt" size="var(--picker-slot-icon-size)" />, selected: true }, { label: 'Clue', media: <Icon name="search" size="var(--picker-slot-icon-size)" />, hint: 'Found later' }] }]} />
);

/* Options that carry a description: aligned to the button's start, the picker is as wide as its options, up to a reading measure */
export const Aligned: Story = () => (
  <Opened label="Use in Studio" align="start" groups={[{ options: [{ label: 'As the opening frame', hint: 'The clip starts on this picture', icon: 'image' }, { label: 'As a reference', hint: 'Studio draws from it, the shot is new', icon: 'bookmark' }] }]} />
);

/* One square for every picture, so the names share an edge: covers, a letter where there is none, and an action among them */
const cover = (from: string, to: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="${from}"/><circle cx="8" cy="5" r="3" fill="${to}"/></svg>`)}`;
export const Square: Story = () => (
  <div style={{ minHeight: 560 }}><Opened label="Your albums" pictures="square" style={{ width: 264 }} groups={[
    { options: [{ label: 'Summer 2026', hint: '59 songs', image: cover('#1c3d5a', '#f2c14e') }, { label: 'Road trip', image: cover('#0f5257', '#f78154'), selected: true }, { label: 'New album', icon: 'plus' }] },
    { title: 'Only yours', end: '12 songs', options: [{ label: 'Everything from the long weekend by the sea', hint: 'Editor', placeholder: 'T' }, { label: 'Birthday', initial: 'B' }, { label: 'New album', icon: 'plus' }] },
  ]} /></div>
);

/* A row heard whole: where it leads is plain by sight, so its spoken name says it */
export const Spoken: Story = () => (
  <Opened label="Listen to" pictures="square" groups={[{ options: [{ label: 'Night Drive', hint: '24 songs', initial: 'N', spoken: 'Night Drive, your library, 24 songs' }, { label: 'Road trip', hint: '12 songs', initial: 'R' }] }]} />
);

/* A value at the end of a heading */
export const GroupEnd: Story = () => (
  <Opened label="Move to" groups={[{ title: 'Your albums', end: '2 of 10', options: [{ label: 'Summer 2026', icon: 'bookmark' }, { label: 'Road trip', icon: 'bookmark' }] }]} />
);

/* Levels: a place with more than one view opens onto them in the Picker's place, with Back and its title; a place with one view is that view */
export const Levels: Story = () => {
  const [place, setPlace] = useState<string | null>(null);
  const places = [{ title: 'Places', options: [{ label: 'Kagari Lighthouse', hint: '3 views', icon: 'place' as const, opens: true }, { label: 'Low Harbor', hint: '1 view · The quay at dusk', icon: 'place' as const }] }];
  const views = [{ options: [{ label: 'Fresnel Lens Mechanism', icon: 'image' as const }, { label: 'Keeper’s Watch Room', icon: 'image' as const }, { label: 'Spiral Stairwell', icon: 'image' as const }] }];
  return <Opened label="Places" groups={place ? views : places} back={place ? { to: 'Places', title: place, onBack: () => setPlace(null) } : undefined} onSelect={(o) => o.opens && setPlace(o.label)} />;
};

export const Playground: Story<PickerProps> = (args) => <div style={room}><div style={stage}><Picker {...args} groups={cast} /></div></div>;
Playground.args = { label: 'Add someone', open: true, anchored: true };
