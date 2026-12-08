import type { Story, StoryDefault } from '@ladle/react';
import { Comment, CommentField } from '@anicanon/sakuga/ui';
import { CommentPin, type CommentPinProps } from './CommentPin';

export default { title: 'AniCanonKit / Productions / CommentPin' } satisfies StoryDefault;

const page = { position: 'relative', width: 420, height: 320, background: 'var(--bg-canvas)', borderRadius: 8 } as const;

export const OnAPage: Story = () => (
  <div style={page}>
    <CommentPin name="Ana" x={20} y={24} />
    <CommentPin name="Bo" ink={2} x={56} y={30} count={1} open onResolve={() => {}}>
      <Comment name="Bo" time="2 min" text="The rain should start here." />
      <Comment name="Ana" time="now" text="Agreed." />
      <CommentField placeholder="Reply" />
    </CommentPin>
    <CommentPin name="Cy" ink={3} x={86} y={70} side="start" />
  </div>
);

export const Playground: Story<CommentPinProps> = (args) => <div style={page}><CommentPin {...args} /></div>;
Playground.args = { name: 'Ana', x: 40, y: 30, ink: 1, count: 0 };
