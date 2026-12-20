import type { Story, StoryDefault } from '@ladle/react';
import take from '@design/blobs/70a79c6a67f31e4250d80f3e68d60502.jpg';
import board from '@design/blobs/a6c677d20d5362900fb4fc56f7761a27.jpg';
import { useState } from 'react';
import { ProgramBar, type ProgramBarProps } from './ProgramBar';

export default { title: 'AniCanonKit / Productions / ProgramBar' } satisfies StoryDefault;

const box = { width: 720, padding: '16px 0' } as const;
const sections: ProgramBarProps['sections'] = [
  { label: '#1 INT. The flat — Day', start: 0, length: 110, image: take },
  { label: '#2 EXT. The roof — Night', start: 110, length: 160, state: 'partial', image: board },
  { label: '#3 INT. The office — Day', start: 270, length: 90, image: take },
  { label: '#4 EXT. The station — Night', start: 360, length: 120, state: 'partial', image: board },
  { label: '#5 EXT. The red line — Dusk', start: 480, length: 180, state: 'missing' },
];
/* An episode: scenes not cut yet too thin to see join into one box */
const episode: ProgramBarProps['sections'] = Array.from({ length: 60 }, (_, i) => ({
  label: '#' + (i + 1) + ' Scene ' + (i + 1), start: i * 60, length: 60, number: i + 1,
  state: i < 22 ? 'cut' as const : i < 24 ? 'partial' as const : 'missing' as const, image: i % 2 ? board : take,
}));
const marks: ProgramBarProps['marks'] = [{ at: 96, label: '1', done: true }, { at: 402, label: '2' }];

export const Cut: Story = () => <div style={box}><ProgramBar duration={400} planned={660} total="6:40 of 11:00" window={{ start: 140, length: 40 }} playhead={161} marks={marks} sections={sections} /></div>;

export const AllCut: Story = () => (
  <div style={box}>
    <ProgramBar duration={660} total="11:00" playhead={30} sections={sections!.map((s) => ({ ...s, state: 'cut' as const }))} />
  </div>
);

export const Playground: Story<ProgramBarProps> = (args) => <div style={box}><ProgramBar {...args} /></div>;
Playground.args = { duration: 400, planned: 660, total: '6:40 of 11:00', playhead: 161, window: { start: 140, length: 40 }, sections, marks };

export const Seekable: Story = () => {
  const [at, setAt] = useState(161);
  return <div style={box}><ProgramBar duration={400} planned={660} total="6:40 of 11:00" playhead={at} marks={marks} sections={sections} onSeek={setAt} /></div>;
};

export const LongEpisode: Story = () => {
  const [at, setAt] = useState(1342);
  return <div style={box}><ProgramBar duration={1440} planned={3600} total="22:22 of 1:00:00" playhead={at} sections={episode} onSeek={setAt} /></div>;
};
