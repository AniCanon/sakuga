import type { Story, StoryDefault } from '@ladle/react';
import kiko from '@design/blobs/49427cdea65a882ce38fbe43e1fc916c.jpg';
import { CommentField, type CommentFieldProps } from './CommentField';

export default { title: 'Sakuga / Content / CommentField' } satisfies StoryDefault;

const col = { display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 520 } as const;

export const Default: Story = () => <div style={col}><CommentField image={kiko} name="Kiko" /></div>;

export const Writing: Story = () => <div style={col}><CommentField image={kiko} name="Kiko" value="That toast." onCancel={() => {}} /></div>;

export const SignedOut: Story = () => <div style={col}><CommentField signedOut={{}} /></div>;

export const Off: Story = () => <div style={col}><CommentField off="Comments are off for this episode" /></div>;

export const Playground: Story<CommentFieldProps> = (args) => <div style={col}><CommentField {...args} /></div>;
Playground.args = { name: 'Kiko', placeholder: 'Add a comment' };
