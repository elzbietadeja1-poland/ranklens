import { FileText } from 'lucide-react';
import { RL, index } from '@/lib/rankings';
import {
  focus,
  edition,
  peers,
  current,
  move,
  standing,
  matches,
  demoUrl,
  workspaceUrl,
} from './preview-data';
export function ReportRender({ large = false }: { large?: boolean }) {
  return (
    <div
      className={large ? 'lp-paper lp-paper-large' : 'lp-paper'}
      aria-label="Illustration of the one-page leadership PDF"
    >
      <div className="lp-paper-top">
        <span>RankLens</span>
        <FileText size={13} />
      </div>
      <div className="lp-paper-content">
        <small>QS 2027 · Leadership brief</small>
        <h3>
          American University
          <br />
          of Sharjah
        </h3>
        <div className="lp-paper-metrics">
          <div>
            <small>World ranking</small>
            <b>{current.label}</b>
          </div>
          <div>
            <small>Change</small>
            <b>+{move?.lo}</b>
          </div>
        </div>
        <span className="lp-paper-subhead">Ranking trajectory</span>
        <svg
          viewBox="0 0 220 65"
          role="img"
          aria-label="AUS improves from rank 364 in 2024 to rank 258 in 2027"
        >
          <path d="M0 15H220M0 36H220M0 57H220" stroke="#e7eeee" fill="none" />
          {[focus, peers[0], peers[1]].map((id, j) => {
            const values = index.editions.map((ed: number) => RL.midpoint(index.rank(id, ed)));
            const points = values
              .map((v: number, i: number) => `${8 + i * 67},${5 + ((v - 150) / 500) * 53}`)
              .join(' ');
            return (
              <polyline
                key={id}
                points={points}
                fill="none"
                stroke={['#137c66', '#497aba', '#a185b8'][j]}
                strokeWidth={j ? 1.5 : 2.5}
              />
            );
          })}
        </svg>
        <div className="lp-paper-years">
          <span>2024</span>
          <span>2025</span>
          <span>2026</span>
          <span>2027</span>
        </div>
        <span className="lp-paper-subhead">Competitive landscape</span>
        {['aub', focus, peers[0]].map((id) => (
          <div className={id === focus ? 'lp-paper-row is-focus' : 'lp-paper-row'} key={id}>
            <span>{index.institution(id).short}</span>
            <strong>{index.rank(id, edition)?.label}</strong>
          </div>
        ))}
        <span className="lp-paper-subhead">The leadership takeaway</span>
        <p>
          Up {move?.lo} places since the previous edition. A consistent comparison, with the
          evidence in view.
        </p>
        <div className="lp-paper-rule" />
        <small className="lp-paper-caveat">
          Curated sample. Sources linked.
          <br />
          Illustrative report using published QS data.
        </small>
      </div>
    </div>
  );
}
