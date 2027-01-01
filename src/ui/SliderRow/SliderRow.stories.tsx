import type { Story, StoryDefault } from '@ladle/react';
import { useState } from 'react';
import { SliderRow, type SliderRowProps } from './SliderRow';

export default { title: 'Sakuga / Forms / SliderRow' } satisfies StoryDefault;

const exposure = (v: number) => { const x = (v - 50) / 25; return (x < 0 ? '−' : '+') + Math.abs(x).toFixed(1); };
const volume = (v: number) => { const d = Math.round((v - 100) / 10); return v === 0 ? 'Off' : (d < 0 ? '−' : '') + Math.abs(d) + ' dB'; };
const col = { display: 'grid', gap: 12, width: 280 } as const;

function Live({ label, start, read }: { label: string; start: number; read: (v: number) => string }) {
  const [v, set] = useState(start);
  return <SliderRow label={label} value={v} onChange={set} readout={read(v)} />;
}

export const Interactive: Story = () => (
  <div style={col}><Live label="Exposure" start={55} read={exposure} /><Live label="Volume" start={70} read={volume} /></div>
);

export const ReadOnly: Story = () => <div style={col}><SliderRow label="Opacity" value={80} readout="80%" /></div>;

export const Disabled: Story = () => <div style={col}><SliderRow label="Glow" value={0} readout="Off" disabled /></div>;

const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
const aloud = (v: number) => (v > 0 ? 'plus ' : v < 0 ? 'minus ' : '') + Math.abs(v);
const pace = (v: number) => ['Very slow', 'Slow', 'Medium', 'Fast', 'Very fast'][v / 50 + 2];

function FromStart({ label, value, start = 0, step = 1, read = signed, size, disabled }: { label: string; value: number; start?: number; step?: number; read?: (v: number) => string; size?: 'lg'; disabled?: boolean }) {
  const [v, set] = useState(value);
  return <SliderRow label={label} value={v} min={-100} max={100} step={step} start={start} readout={read(v)} size={size} disabled={disabled} onChange={set} />;
}

/* Settings that start somewhere: at the start, moved either way, from a start off the middle, off, and a word as the readout */
export const Start: Story = () => (
  <div style={col}>
    <FromStart label="Contrast" value={0} />
    <FromStart label="Warmth" value={-45} />
    <FromStart label="Saturation" value={60} />
    <FromStart label="Shadows" value={25} start={-30} />
    <FromStart label="Grain" value={60} disabled />
    <FromStart label="Pace" value={50} step={50} read={pace} />
  </div>
);

/* onSettle hears once for each change that is finished, however many values it passed */
export const Settle: Story = () => {
  const [v, set] = useState(-20), [times, count] = useState(0);
  return (
    <div style={col}>
      <SliderRow label="Warmth" value={v} min={-100} max={100} start={0} readout={signed(v)} onChange={set} onSettle={() => count((n) => n + 1)} />
      <output>{`Settled ${times} ${times === 1 ? 'time' : 'times'}`}</output>
    </div>
  );
};

/* The sign said as a word; what shows stays the same */
export const Spoken: Story = () => {
  const [v, set] = useState(40);
  return <div style={col}><SliderRow label="Warmth" value={v} min={-100} max={100} start={0} readout={signed(v)} spoken={aloud(v)} onChange={set} /></div>;
};

/* One width for every readout, so the tracks are one length whether it is a number, a word or two lines of words */
const widths = (
  <>
    <SliderRow label="Contrast" value={40} min={-100} start={0} readout="+40" valueWidth="4.5rem" />
    <SliderRow label="Pace" value={50} min={-100} start={0} readout="Fast" valueWidth="4.5rem" />
    <SliderRow label="Mood" value={-100} min={-100} start={0} readout="Noticeably very cool" valueWidth="4.5rem" />
  </>
);
export const ValueWidth: Story = () => <div style={{ ...col, width: 340 }}>{widths}</div>;

export const ValueWidthLargeText: Story = () => <div className="large-text"><div style={{ ...col, width: 372, gap: 24 }}>{widths}</div></div>;

export const Large: Story = () => (
  <div style={{ ...col, gap: 24 }}>
    <FromStart label="Warmth" value={-45} size="lg" />
    <FromStart label="Pace" value={50} step={50} read={pace} size="lg" />
    <Live label="Volume" start={70} read={volume} />
  </div>
);

export const Playground: Story<SliderRowProps> = (args) => <div style={col}><SliderRow {...args} /></div>;
Playground.args = { label: 'Opacity', value: 80, readout: '80%', disabled: false };
