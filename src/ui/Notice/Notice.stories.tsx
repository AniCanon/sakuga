import type { Story, StoryDefault } from '@ladle/react';
import { Button } from '../Button/Button';
import { Loader } from '../Loader/Loader';
import { Notice, type NoticeProps } from './Notice';

export default { title: 'Sakuga / Feedback / Notice' } satisfies StoryDefault;

const column = { display: 'grid', gap: 12, maxWidth: 640 } as const;

export const Info: Story = () => <div style={column}><Notice title="Build changed." text="New looks use it." /></div>;

export const Attention: Story = () => (
  <div style={column}>
    <Notice tone="attention" title="Two scenes need a Festival look." text="Nothing fits yet.">
      <Button size="sm" icon="plus">Add a look</Button>
    </Notice>
  </div>
);

export const WithIcon: Story = () => <div style={column}><Notice icon="comment" title="Aiko left a note." text="Scene 5 contradicts the story." /></div>;

export const WithMedia: Story = () => <div style={column}><Notice media={<Loader size={20} label="Rendering" />} title="Rendering your take." text="It lands in about a minute." /></div>;

export const Playground: Story<NoticeProps> = (args) => <div style={column}><Notice {...args} /></div>;
Playground.args = { title: 'Build changed.', text: 'New looks use it.' };
Playground.argTypes = { tone: { options: ['info', 'attention'], control: { type: 'radio' }, defaultValue: 'info' } };

/* Floating: lifted off the page at its foot, over what the page pins. The frame holds it here as the window would */
export const Floating: Story = () => (
  <div style={{ position: 'relative', height: 240, transform: 'translateZ(0)' }}>
    <Notice floating title="Cookies" text="We use cookies to understand how AniCanon is used. You choose whether we may.">
      <Button variant="secondary" size="sm">No, thanks</Button>
      <Button size="sm">Allow</Button>
    </Notice>
  </div>
);

/* Panel edit's inspector is 268 wide: the action drops under the words there */
const narrow = { display: 'grid', gap: 12, width: 268 } as const;

export const Narrow: Story = () => (
  <div style={narrow}>
    <Notice tone="attention" title="The price didn’t load" text="Edit panel waits for it. Your painting and words are kept.">
      <Button size="sm" variant="secondary">Load the price again</Button>
    </Notice>
    <Notice title="Build changed." text="New looks use it." />
  </div>
);

/** A title with text takes its own line; either one alone stays one line. */
export const TitleAndText: Story = () => (
  <div style={{ display: 'grid', gap: 12, width: 280 }}>
    <Notice tone="attention" title="Couldn’t draw this panel" text="Nothing was charged." />
    <Notice title="Couldn’t draw this panel" />
    <Notice text="Nothing was charged." />
  </div>
);
