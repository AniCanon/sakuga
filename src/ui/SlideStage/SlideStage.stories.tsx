import { useState } from 'react';
import type { Story, StoryDefault } from '@ladle/react';
import episode from '@design/blobs/d8ef67e68060bc99325a2ea0307216d2.jpg';
import short from '@design/blobs/70a79c6a67f31e4250d80f3e68d60502.jpg';
import manga from '@design/blobs/a6c677d20d5362900fb4fc56f7761a27.jpg';
import { SlideBars } from '../SlideBars/SlideBars';
import { SlideStage, type SlideStageProps } from './SlideStage';

export default { title: 'Sakuga / Content / SlideStage' } satisfies StoryDefault;

const slides = [{ image: episode, alt: 'The Legacy of Blood' }, { image: short, alt: 'Pub Club' }, { image: manga, alt: 'Bad Memories', position: '50% 20%' }];
const bars = slides.map((s) => ({ label: s.alt }));

/* As home's hero draws it: swipe or press a bar to turn; a finger held down holds the slide's time */
export const Hero: Story = () => {
  const [at, setAt] = useState(0), [held, setHeld] = useState(false);
  return (
    <section aria-roledescription="carousel" aria-label="Featured" data-theme="dark" style={{ height: 360 }}>
      <SlideStage slides={slides} current={at} onPick={setAt} onHold={setHeld} style={{ height: '100%' }}>
        <div style={{ position: 'absolute', left: 24, right: 24, bottom: 24 }}>
          <SlideBars slides={bars} current={at} onPick={setAt} paused={held} />
        </div>
      </SlideStage>
    </section>
  );
};

export const Playground: Story<SlideStageProps> = (args) => <div data-theme="dark" style={{ height: 360 }}><SlideStage style={{ height: '100%' }} {...args} /></div>;
Playground.args = { slides, current: 1, loop: true };
