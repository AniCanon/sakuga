import { useState } from 'react';
import type { Story, StoryDefault } from '@ladle/react';
import art from '@design/blobs/dc889fdc8d3ca88f17aa579da03ad184.jpg';
import { Thumb } from '../Thumb/Thumb';
import type { SubjectPoint } from '../../internal/subject';
import { FocusPoint } from './FocusPoint';

export default { title: 'Sakuga / Inputs / FocusPoint' } satisfies StoryDefault;

export const WithCrops: Story = () => {
  const [v, set] = useState<SubjectPoint>({ x: 0.3, y: 0.4 });
  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', maxWidth: 820 }}>
      <div style={{ flex: 1 }}><FocusPoint image={art} ratio="16:9" value={v} onChange={set} /></div>
      <div style={{ width: 120 }}><Thumb image={art} alt="Square crop" ratio="1 / 1" focus={v} /></div>
      <div style={{ width: 90 }}><Thumb image={art} alt="Tall crop" ratio="9 / 16" focus={v} /></div>
    </div>
  );
};

export const Still: Story = () => <div style={{ maxWidth: 620 }}><FocusPoint image={art} ratio="16:9" value={{ x: 0.7, y: 0.3 }} /></div>;
