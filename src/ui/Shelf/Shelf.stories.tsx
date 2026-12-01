import type { Story, StoryDefault } from '@ladle/react';
import episode from '@design/blobs/d8ef67e68060bc99325a2ea0307216d2.jpg';
import short from '@design/blobs/70a79c6a67f31e4250d80f3e68d60502.jpg';
import manga from '@design/blobs/a6c677d20d5362900fb4fc56f7761a27.jpg';
import { MediaCard } from '../MediaCard/MediaCard';
import { Shelf, type ShelfProps } from './Shelf';

export default { title: 'Sakuga / Content / Shelf' } satisfies StoryDefault;

const art = [episode, short, manga];
const cards = [0, 1, 2, 3, 4, 5].map((i) => <MediaCard key={i} kind="episode" href="#" image={art[i % 3]} title={`Episode ${i + 1}`} meta="Sample series" />);

/* Three to a page, as the board draws it; Back and More come with the pointer */
export const ContinueWatching: Story = () => (
  <div style={{ padding: '0 56px' }}>
    <Shelf label="Continue watching" columns={3}>{cards}</Shelf>
  </div>
);

/* A phone: 1.4 episodes to a page, the next card's edge showing, running to the screen's edges */
export const Phone: Story = () => (
  <div style={{ width: 390, padding: '0 20px', boxSizing: 'border-box' }}>
    <Shelf label="Continue watching" columns={1.4} bleed={20}>{cards}</Shelf>
  </div>
);

export const Playground: Story<ShelfProps> = (args) => <Shelf {...args}>{cards}</Shelf>;
Playground.args = { label: 'Continue watching', columns: 4 };
