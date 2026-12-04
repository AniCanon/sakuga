import type { Story, StoryDefault } from '@ladle/react';
import kiko from '@design/blobs/49427cdea65a882ce38fbe43e1fc916c.jpg';
import { Comment, type CommentProps } from './Comment';

export default { title: 'Sakuga / Content / Comment' } satisfies StoryDefault;

const col = { display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 520 } as const;
const long = 'The night they finished what he started. I watched it twice and the second time the toast landed even harder: the room goes quiet, the glasses go up, and nobody says his name. That silence is the whole episode.';

export const Default: Story = () => (
  <div style={col}>
    <Comment name="Kiko" image={kiko} time="2 h" text="That toast. I wasn’t ready." likes="1.2K" liked />
    <Comment name="Ken" time="Yesterday" text={long} likes={12} />
  </div>
);

export const Creator: Story = () => (
  <div style={col}>
    <Comment name="Aya Mori" initial="A" badge="Creator" pinned="Pinned by Aya Mori" time="3 d" text="Episode 2 is out Friday." likes="340"
      menu={{ items: [{ label: 'Delete', tone: 'danger' }] }} />
  </div>
);

export const Posting: Story = () => (
  <div style={col}>
    <Comment name="Kiko" image={kiko} text="On its way." pending />
    <Comment name="Kiko" image={kiko} text="This one didn’t make it." failed={{}} />
  </div>
);

export const Playground: Story<CommentProps> = (args) => <div style={col}><Comment {...args} /></div>;
Playground.args = { name: 'Kiko', time: '2 h', text: long, likes: '1.2K', lines: 4 };

/* The author sees their own comment the creator hid; nobody else is sent it */
export const Hidden: Story = () => (
  <div style={col}>
    <Comment name="Kiko" image={kiko} time="2 h" text="Spoilers for episode 3 inside." likes={2} hidden menu={{ items: [{ label: 'Delete', tone: 'danger' }] }} />
  </div>
);
