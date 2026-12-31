import type { Story, StoryDefault } from '@ladle/react';
import still from '@design/blobs/70a79c6a67f31e4250d80f3e68d60502.jpg';
import { Button } from '../Button/Button';
import { VideoPlayer, type VideoPlayerProps } from './VideoPlayer';

export default { title: 'Sakuga / Media / VideoPlayer' } satisfies StoryDefault;

const page = { padding: 20, maxWidth: 640 } as const;
const clip = { name: 'Red Line fight', alt: 'Two fighters trade blows on a platform', poster: still, duration: 8 };

export const Paused: Story = () => <div style={page}><VideoPlayer {...clip} time={3} /></div>;

export const Playing: Story = () => <div style={page}><VideoPlayer {...clip} time={5} playing /></div>;

export const Loading: Story = () => <div style={page}><VideoPlayer {...clip} time={5} playing loading /></div>;

export const Ended: Story = () => <div style={page}><VideoPlayer {...clip} time={8} ended /></div>;

/* Studio's stage: the column's height, as large as the shape allows */
export const Fill: Story = () => <div style={{ ...page, maxWidth: 'none', height: 360, display: 'flex', flexDirection: 'column' }}><VideoPlayer {...clip} time={3} fill /></div>;

export const Square: Story = () => <div style={{ ...page, maxWidth: 360 }}><VideoPlayer {...clip} time={3} ratio={1} /></div>;

export const Playground: Story<VideoPlayerProps> = (args) => <div style={page}><VideoPlayer {...clip} {...args} /></div>;
Playground.args = { time: 3, duration: 8, playing: false, loading: false, ended: false, muted: false };

const episode = { title: 'The Legacy of Blood', alt: 'Kiko on the platform before the last train', poster: still, duration: 1320, step: 10,
  chapters: [{ at: 0, title: 'Cold open' }, { at: 300, title: 'The toast' }, { at: 900, title: 'The last train' }],
  caption: 'To the people who did what I couldn’t do alone.' };

/* An episode paused partway: play in the bar, the chapter named, captions on */
export const Episode: Story = () => <div style={page}><VideoPlayer {...episode} time={420} /></div>;

/* Paused partway with something of the app's: a note on the picture that takes a press, clear of the caption and the controls */
export const EpisodePausedNote: Story = () => (
  <div style={{ ...page, maxWidth: 880 }}>
    <VideoPlayer {...episode} time={420} paused={<div style={{ position: 'absolute', left: 20, top: 20 }}><Button variant="media-secondary" shape="pill">About this moment</Button></div>} />
  </div>
);

export const EpisodeSkipIntro: Story = () => <div style={page}><VideoPlayer {...episode} time={20} skip={{ label: 'Skip intro', from: 5, to: 90 }} /></div>;

export const EpisodeTracks: Story = () => (
  <div style={{ ...page, maxWidth: 720 }}>
    <VideoPlayer {...episode} time={420} tracksOpen tracks={{ audio: [{ label: 'Japanese', value: 'ja' }], subtitles: [{ label: 'English', value: 'en' }, { label: 'Português (Brasil)', value: 'pt-BR' }, { label: 'Off', value: 'off' }] }} audio="ja" subtitles="en" />
  </div>
);

/* The phone form: back, play and forward in the middle, the time and track along the foot */
export const EpisodePhone: Story = () => <div style={{ ...page, maxWidth: 390 }}><VideoPlayer {...episode} time={420} compact /></div>;
