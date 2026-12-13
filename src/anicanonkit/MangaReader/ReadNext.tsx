import { List, ListRow, MediaCard } from '@anicanon/sakuga/ui';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';

/** The next issue in the series. */
export interface NextIssue { title: string; meta?: string; image?: string; href?: string; onClick?(): void }

/* Read next, on the end page of an issue that has no end page of its own */
export function ReadNext({ next }: { next: NextIssue }) {
  const tx = useWords(ownWords);
  return (
    <div className="sk-reader__next">
      {/* A row is a list item, so it stands in a list of one, named for what it offers */}
      <List label={tx('readNext')}>
        <ListRow title={next.title} href={next.href} onClick={next.onClick}>
          <span slot="lead"><MediaCard kind="manga" image={next.image} width={56} /></span>
          <span slot="main">
            <span className="sk-reader__nextnames">
              <span className="sk-reader__eyebrow">{tx('readNext')}</span>
              <span className="sk-reader__nexttitle">{next.title}</span>
              {next.meta && <span className="sk-reader__meta">{next.meta}</span>}
            </span>
          </span>
        </ListRow>
      </List>
    </div>
  );
}
