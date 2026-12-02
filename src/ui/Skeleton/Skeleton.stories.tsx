import type { Story, StoryDefault } from '@ladle/react';
import { Skeleton, type SkeletonProps } from './Skeleton';

export default { title: 'Sakuga / Content / Skeleton' } satisfies StoryDefault;

/* An episode's view on its way, laid out as it will lie: its still, its names, two lines of its summary */
export const Episode: Story = () => (
  <div aria-busy="true" style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 24, maxWidth: 480 }}>
    <Skeleton ratio="16/9" width={160} />
    <div style={{ flex: 1 }}><Skeleton lines={3} /></div>
  </div>
);

export const Portrait: Story = () => <div style={{ padding: 24 }}><Skeleton round width={48} height={48} /></div>;

export const Playground: Story<SkeletonProps> = (args) => <div style={{ padding: 24, maxWidth: 480 }}><Skeleton {...args} /></div>;
Playground.args = { lines: 3 };
