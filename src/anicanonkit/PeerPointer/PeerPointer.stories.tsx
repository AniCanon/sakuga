import type { Story, StoryDefault } from '@ladle/react';
import { PeerPointer, type PeerPointerProps } from './PeerPointer';

export default { title: 'AniCanonKit / Productions / PeerPointer' } satisfies StoryDefault;

const page = { position: 'relative', width: 420, height: 300, background: 'var(--bg-canvas)', borderRadius: 8 } as const;

export const OnAPage: Story = () => (
  <div style={page}>
    <PeerPointer name="Ana" x={18} y={20} />
    <PeerPointer name="Bo" x={58} y={34} ink={2} note="This panel next?" time="now" />
    <PeerPointer name="Cy" x={30} y={66} ink={3} />
    <PeerPointer name="Di" x={72} y={72} ink={4} />
  </div>
);

export const Writing: Story = () => (
  <div style={page}>
    <PeerPointer name="You" x={30} y={30}><input aria-label="Note" placeholder="Say something" /></PeerPointer>
  </div>
);

export const Playground: Story<PeerPointerProps> = (args) => <div style={page}><PeerPointer {...args} /></div>;
Playground.args = { name: 'Ana', x: 40, y: 30, ink: 1, note: 'This panel next?', time: 'now' };
