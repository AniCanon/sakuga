import { useState } from 'react';
import type { Story, StoryDefault } from '@ladle/react';
import page3 from '@design/blobs/58712152b2bba652710113a4960adac9.jpg';
import page4 from '@design/blobs/944d9f8fbc4c3282ba308bf4409eae96.jpg';
import { PagePicker, type PageOption, type PagePickerProps } from './PagePicker';

export default { title: 'AniCanonKit / Manga / PagePicker' } satisfies StoryDefault;

const pages: PageOption[] = [
  { value: 'p3', label: 'Page 3', image: page3 },
  { value: 'p4', label: 'Page 4', image: page4 },
  { value: 'p5', label: 'Page 5', image: page3 },
  { value: 'p6', label: 'Page 6', image: page4 },
];

export const Cover: Story = () => {
  const [value, setValue] = useState('p3');
  return <PagePicker label="Cover" value={value} onChange={setValue} options={pages} />;
};

export const Disabled: Story = () => <PagePicker label="Cover" value="p4" options={pages} disabled />;

export const Playground: Story<PagePickerProps> = (args) => <PagePicker {...args} />;
Playground.args = { label: 'Cover', value: 'p3', options: pages, width: 40 };
