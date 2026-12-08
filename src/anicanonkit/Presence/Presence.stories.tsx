import type { Story, StoryDefault } from '@ladle/react';
import { Presence, type PresenceProps } from './Presence';

export default { title: 'AniCanonKit / Productions / Presence' } satisfies StoryDefault;

export const Three: Story = () => <Presence people={[{ name: 'Ana' }, { name: 'Bo', ink: 2 }, { name: 'Cy', ink: 3 }]} />;

export const More: Story = () => <Presence people={[{ name: 'Ana' }, { name: 'Bo', ink: 2 }, { name: 'Cy', ink: 3 }, { name: 'Di', ink: 4 }, { name: 'Ed' }]} />;

export const Playground: Story<PresenceProps> = (args) => <Presence {...args} />;
Playground.args = { people: [{ name: 'Ana' }, { name: 'Bo', ink: 2 }], max: 3 };
