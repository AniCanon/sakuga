import type { Story, StoryDefault } from '@ladle/react';
import { useState, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { OptionTiles } from '../OptionTiles/OptionTiles';
import { Inspector, type InspectorProps } from './Inspector';
import { InspectorActions, InspectorAlign, InspectorChoice } from './InspectorChoice';
import { InspectorField, InspectorFields, InspectorSlider, InspectorText } from './InspectorField';
import { InspectorItem, InspectorNote } from './InspectorItem';
import { InspectorPicker } from './InspectorPicker';
import { InspectorLink, InspectorRow, InspectorSection } from './InspectorSection';
import type { InspectorBoard } from './board';

export default { title: 'Sakuga / Content / Inspector' } satisfies StoryDefault;

const Pane = ({ height = 560, children }: { height?: number; children: ReactNode }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', height, width: 720, background: 'var(--bg-canvas)' }}>
    <div style={{ display: 'flex', width: 320, boxShadow: 'inset 1px 0 0 var(--border-hairline)' }}>{children}</div>
  </div>
);
const shapes = [{ value: 'rect', icon: 'shape-rect', label: 'Rectangle' }, { value: 'free', icon: 'shape-free', label: 'Freeform' }, { value: 'circle', icon: 'shape-circle', label: 'Circle' }] as const;
const moods = [{ value: 'Melancholic', label: 'Melancholic', icon: 'clock' }, { value: 'Tense', label: 'Tense', icon: 'bolt' }, { value: 'Warm', label: 'Warm', icon: 'heart' }] as const;

function PanelSide({ height, start = false }: { height?: number; start?: boolean }) {
  const [box, setBox] = useState({ x: 0, y: 38, w: 74, h: 62 }), [shape, setShape] = useState('rect'), [mood, setMood] = useState('Melancholic');
  const [open, setOpen] = useState(start), [border, setBorder] = useState(6);
  const side = (key: keyof typeof box, prefix: string, label: string) => (
    <InspectorField label={label} prefix={prefix} value={box[key]} unit="%" min={0} max={100} onChange={(n) => setBox({ ...box, [key]: n })} />
  );
  return (
    <Pane height={height}>
      <Inspector label="Panel 5.3" remove={{ label: 'Delete panel' }} foot={<Button variant="secondary">Draw again</Button>}>
        <InspectorSection title="Panel 5.3" lead note="Drawn">
          <span slot="actions"><IconButton variant="plain" icon="clock" label="Versions" hint /><IconButton variant="plain" icon="more" label="More options" hint /></span>
          <InspectorActions label="Picture" items={[{ icon: 'edit', label: 'Edit' }, { icon: 'crop', label: 'Adjust' }, { icon: 'image', label: 'Remove picture' }]} />
          <InspectorRow label="Movement" value="Still" />
        </InspectorSection>
        <InspectorSection title="Direction">
          <span slot="link"><InspectorLink label="Layout 5.3" /></span>
          <InspectorRow label="Shot" value="Over the shoulder" />
          <InspectorRow label="Mood" value={mood} open={open} onClick={() => setOpen(!open)}>
            <span slot="picker">
              <InspectorPicker title="Mood" open={open} onClose={() => setOpen(false)}><OptionTiles ariaLabel="Mood" columns={3} value={mood} options={[...moods]} onChange={setMood} /></InspectorPicker>
            </span>
          </InspectorRow>
        </InspectorSection>
        <InspectorSection title="Frame">
          <span slot="actions"><IconButton variant="plain" icon="bring-to-front" label="Bring to front" hint /><IconButton variant="plain" icon="send-to-back" label="Send to back" hint /></span>
          <InspectorFields label="Position and size">{side('x', 'X', 'X position')}{side('y', 'Y', 'Y position')}{side('w', 'W', 'Width')}{side('h', 'H', 'Height')}</InspectorFields>
          <InspectorRow label="Shape"><InspectorChoice label="Shape" value={shape} onChange={setShape} options={[...shapes]} /></InspectorRow>
          <InspectorSlider label="Border" value={border} unit=" px" min={0} max={24} onChange={setBorder} />
        </InspectorSection>
      </Inspector>
    </Pane>
  );
}

export const Panel: Story = () => <PanelSide />;
export const Scrolls: Story = () => <PanelSide height={320} />;
export const Choosing: Story = () => <PanelSide start />;

export const Dialogue: Story = () => {
  const [words, setWords] = useState('Why does she keep calling…');
  return (
    <Pane>
      <Inspector label="Dialogue 5.4" remove={{ label: 'Delete dialogue' }}>
        <InspectorSection title="Dialogue 5.4" lead note="In panel 5.4" />
        <InspectorSection title="Text"><InspectorText label="Text" value={words} rows={2} onChange={setWords} /></InspectorSection>
        <InspectorSection title="Style">
          <InspectorRow label="Border" value="Ink" swatch="#16151a"><InspectorField label="Border width" value={6} unit=" px" onChange={() => {}} /></InspectorRow>
          <InspectorRow label="Line" value="Pen" icon="line-pen" />
        </InspectorSection>
        <InspectorSection title="Line up">
          <InspectorAlign label="Line up" options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }, { value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }]} />
        </InspectorSection>
      </Inspector>
    </Pane>
  );
};

export const Items: Story = () => (
  <Pane>
    <Inspector label="Page 5">
      <InspectorSection title="Page 5" lead note="Drawing" busy />
      <InspectorSection title="Panels" note="3">
        <InspectorItem number={1} title="Window" value="Drawn" onClick={() => {}} />
        <InspectorItem number={2} title="Phone" value="Drawn" selected onClick={() => {}} />
        <InspectorItem number={3} title="Door" value="Not drawn" muted />
      </InspectorSection>
      <InspectorSection title="Cast"><InspectorItem initial="B" round title="Bruce" sub="Coat, tired" onClick={() => {}} /></InspectorSection>
      <InspectorSection title="Video"><InspectorNote title="The video failed" text="Nothing was charged" /></InspectorSection>
    </Inspector>
  </Pane>
);

/* A narrow picker: with the item ticked, its long fact shortens first and the title stays whole */
export const LongFact: Story = () => (
  <div style={{ width: 280, padding: 'var(--space-base)', background: 'var(--bg-canvas)' }}>
    <InspectorItem icon="clock" title="A mesma da página" value="Depois de “Tokuemon never reaches the far bank”" selected onClick={() => {}}>
      <Icon name="check" size="var(--inspector-icon-size)" />
    </InspectorItem>
    <InspectorItem icon="clock" title="Antes de “Kenji”" value="Episódio 2" onClick={() => {}} />
  </div>
);

export const Off: Story = () => {
  const reason = 'Wait until the video is ready.';
  return (
    <Pane>
      <Inspector label="Panel 5.3" remove={{ label: 'Delete panel', disabled: true, reason }}>
        <InspectorSection title="Panel 5.3" lead note="Making its video" busy>
          <InspectorActions label="Picture" items={[{ icon: 'edit', label: 'Edit', disabled: true, reason }, { icon: 'crop', label: 'Adjust', disabled: true, reason }]} />
          <InspectorRow label="Movement" value="Slow push in" disabled reason={reason} />
          <InspectorRow label="Shape"><InspectorChoice label="Shape" value="rect" options={[...shapes]} disabled /></InspectorRow>
          <InspectorSlider label="Border" value={6} unit=" px" max={24} disabled />
        </InspectorSection>
      </Inspector>
    </Pane>
  );
};

export const States: Story = () => {
  const boards: (InspectorBoard | undefined)[] = [undefined, 'hover', 'focus', 'drag'];
  return (
    <Pane height={720}>
      <Inspector label="Every state">
        {boards.map((board) => (
          <InspectorSection key={board ?? 'rest'} title={board ?? 'rest'}>
            <InspectorRow label="Mood" value="Tense" board={board} />
            <InspectorFields label={`Position, ${board ?? 'rest'}`} columns={2}>
              <InspectorField label="X position" prefix="X" value={10} unit="%" board={board} onChange={() => {}} /><InspectorField label="Name" value="Window" board={board} onChange={() => {}} />
            </InspectorFields>
            <InspectorActions label={`Picture, ${board ?? 'rest'}`} items={[{ icon: 'edit', label: 'Edit', board }, { icon: 'crop', label: 'Adjust', pressed: true, board }]} />
          </InspectorSection>
        ))}
      </Inspector>
    </Pane>
  );
};

export const Playground: Story<InspectorProps> = (args) => <Pane><Inspector {...args}><InspectorSection title="Panel 5.3" lead note="Drawn" /></Inspector></Pane>;
Playground.args = { label: 'Panel 5.3', remove: { label: 'Delete panel' } };
