import type { Story, StoryDefault } from '@ladle/react';
import { Button, Skeleton } from '@anicanon/sakuga/ui';
import { AppView, type AppViewProps } from './AppView';

export default { title: 'AniCanonKit / AppView' } satisfies StoryDefault;

/* An episode inside another app's chat: its names, Open in AniCanon, a price to confirm at the foot */
export const Episode: Story = () => (
  <div style={{ maxWidth: 560 }}>
    <AppView eyebrow="EBA · Season 1 · Episode 3" title="The Drain" href="#episode" border note="Balance after: 1,240" actions={<Button variant="primary">Start</Button>}>
      <p style={{ margin: 0 }}>Lisa follows Tattoo past the station into the drain.</p>
    </AppView>
  </div>
);

/* Loading: skeletons in the shape of what comes, the region busy */
export const Loading: Story = () => (
  <div style={{ maxWidth: 560 }}>
    <AppView title="The Drain" border busy>
      <Skeleton lines={3} />
    </AppView>
  </div>
);

export const Playground: Story<AppViewProps> = (args) => <div style={{ maxWidth: 560 }}><AppView {...args}>Body</AppView></div>;
Playground.args = { eyebrow: 'EBA · Season 1 · Episode 3', title: 'The Drain', href: '#episode', border: true };
