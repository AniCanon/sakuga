import type { Story, StoryDefault } from '@ladle/react';
import { TemplatePicture, type TemplatePictureProps } from './TemplatePicture';

export default { title: 'AniCanonKit / Manga / TemplatePicture' } satisfies StoryDefault;

const frames: TemplatePictureProps['frames'] = [{ x: 4, y: 4, w: 92, h: 40 }, { x: 4, y: 46, w: 44, h: 50 }, { x: 52, y: 46, w: 44, h: 50 }, { x: 30, y: 30, w: 40, h: 30, inset: true }];

export const Layout: Story = () => <div style={{ width: 120 }}><TemplatePicture frames={frames} focus={0} /></div>;

export const Playground: Story<TemplatePictureProps> = (args) => <div style={{ width: 160 }}><TemplatePicture {...args} /></div>;
Playground.args = { frames, focus: 0 };
