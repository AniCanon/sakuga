import type { Story, StoryDefault } from '@ladle/react';
import { useState } from 'react';
import { ScreenplayEditor, type ScreenplayEditorProps } from './ScreenplayEditor';

export default { title: 'AniCanonKit / Writing / ScreenplayEditor' } satisfies StoryDefault;

const page = { width: 640 } as const;
const cast = [{ id: 'c1', name: 'Kiko' }, { id: 'c2', name: 'Toddy' }];
const places = [{ id: 'p1', name: 'Sé station' }];
const scene = '## INT. TODDY’S BEDROOM — NIGHT\n\nHis phone lights up. @[Kiko:c1]’s name.\n\n@[Kiko:c1]:\n(quietly)\nPick up. I’m at #Sé station.\n\nCUT TO:';

export const Scene: Story = () => {
  const [value, setValue] = useState(scene);
  return <div style={page}><ScreenplayEditor value={value} onChange={setValue} mentions={{ cast, places }} /></div>;
};

export const NewScene: Story = () => {
  const [value, setValue] = useState('');
  return <div style={page}><ScreenplayEditor value={value} onChange={setValue} mentions={{ cast, places }} placeholders={{ slug: 'INT. or EXT. · the place · the time', action: 'What we see' }} /></div>;
};

export const WithKeys: Story = () => {
  const [value, setValue] = useState(scene);
  return <div style={page}><ScreenplayEditor value={value} onChange={setValue} mentions={{ cast, places }} showKeys /></div>;
};

const script = `${scene}\n\n## EXT. PLATFORM — NIGHT\n<!-- at-the-same-time: cut-between -->\nThe last train pulls in. @Kenji watches from the stairs.`;

export const Plain: Story = () => {
  const [value, setValue] = useState(script);
  return <div style={{ width: 960 }}><ScreenplayEditor plain value={value} onChange={setValue} mentions={{ cast, places }} toldLabel={() => 'Cut between scene 1 and scene 2'} showKeys /></div>;
};

const prose = '@[Kiko (Winter):character:c1] climbs to the roof of @[The tower:location:p1]. Below her, @[Old town:district:d1] is dark.';

export const Prose: Story = () => {
  const [value, setValue] = useState(prose);
  const proseMentions = { cast: [{ id: 'c1', name: 'Kiko', looks: [{ name: 'Winter' }], line: 'The courier' }, { id: 'c2', name: 'Toddy' }], places: [{ id: 'p1', name: 'The tower' }, { id: 'd1', name: 'Old town', category: 'district' as const }] };
  return <div style={page}><ScreenplayEditor prose label="Section 2" value={value} onChange={(v) => setValue(v)} mentions={proseMentions} placeholder="What happens here" /></div>;
};

export const Playground: Story<ScreenplayEditorProps> = (args) => <div style={page}><ScreenplayEditor {...args} /></div>;
Playground.args = { value: scene, mentions: { cast, places }, plain: false, showKeys: false };
