import { useState } from 'react';
import type { Story, StoryDefault } from '@ladle/react';
import { SlideBars, type SlideBarsProps } from './SlideBars';

export default { title: 'Sakuga / Content / SlideBars' } satisfies StoryDefault;

const slides = ['EBA', 'Pub Club', 'Beta Attack Squad', 'Bad Memories', 'Motherland Adventures'].map((label) => ({ label }));

/* On art, as the hero draws it: the current bar filling, the pause after the bars */
export const OnArt: Story = () => {
  const [at, setAt] = useState(0), [held, setHeld] = useState(false);
  return (
    <div data-theme="dark" style={{ padding: 24, background: 'var(--bg-media, #0b0b0d)' }}>
      <SlideBars slides={slides} current={at} onPick={setAt} paused={held} onPause={() => setHeld(!held)} />
    </div>
  );
};

export const Playground: Story<SlideBarsProps> = (args) => <div data-theme="dark" style={{ padding: 24, background: 'var(--bg-media, #0b0b0d)' }}><SlideBars {...args} /></div>;
Playground.args = { slides, current: 1, paused: true };
