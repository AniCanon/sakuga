import type { Story, StoryDefault } from '@ladle/react';
import logo from '@design/blobs/fe1ad0448c6172481992ffed4833b463.png';
import { LoaderContext } from '../../internal/loader';
import { MarkContext } from '../../internal/mark';
import { AniCanonLoader } from '../AniCanonLoader/AniCanonLoader';
import { MediaCard } from '../../ui/MediaCard/MediaCard';
import { Mark, type MarkProps } from './Mark';

export default { title: 'AniCanonKit / AniCanon / Mark' } satisfies StoryDefault;

export const Sizes: Story = () => (
  <div style={{ display: 'flex', gap: 28, alignItems: 'center', color: 'var(--text-muted)' }}>
    <Mark size={16} />
    <Mark size={28} />
    <Mark size={48} />
  </div>
);

/* AniCanon sets its mark once (<Sakuga mark>): a missing picture shows it over its words, a known series its logo, a coming one the loader */
export const InAnEmptyPicture: Story = () => (
  <LoaderContext.Provider value={AniCanonLoader}><MarkContext.Provider value={Mark}>
    <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <MediaCard kind="episode" width={280} title="The Burning" meta="Episode 3 · Write scene 1" href="#" />
      <MediaCard kind="episode" width={280} logo={logo} logoAlt="EBA" title="The Legacy of Blood" meta="EBA · Season 1 · Episode 1" href="#" />
      <MediaCard kind="short" width={140} loading title="The popcorn incident" href="#" />
      <MediaCard kind="manga" width={150} title="The Winter" meta="Bad Memories · 15 pages" href="#" />
    </div>
  </MarkContext.Provider></LoaderContext.Provider>
);

export const Playground: Story<MarkProps> = (args) => <Mark {...args} />;
Playground.args = { size: 28 };
