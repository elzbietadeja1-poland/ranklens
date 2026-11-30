import {
  BarChart3,
  Users,
  FileText,
  Target,
  Database,
  ShieldCheck,
  ChevronDown,
  Search,
  Check,
} from 'lucide-react';
import { index } from '@/lib/rankings';
import { Trajectory } from '@/components/charts/ranking-trajectory';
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
export function ProductRender({ mode }: { mode: 'overview' | 'peers' | 'brief' }) {
  return (
    <div
      className="lp-product-render"
      id="product-preview"
      role="tabpanel"
      aria-labelledby={'preview-' + mode}
    >
      <aside aria-hidden="true">
        <div className="lp-mini-brand">
          <span className="lp-mark">
            <i />
            <i />
            <i />
          </span>
          RankLens
        </div>
        <small>Rankings workspace</small>
        {[
          { key: 'overview', icon: BarChart3, label: 'Overview' },
          { key: 'peers', icon: Users, label: 'Peer benchmarking' },
          { key: 'brief', icon: FileText, label: 'Leadership brief' },
          { key: 'targets', icon: Target, label: 'Strategic targets' },
          { key: 'data', icon: Database, label: 'Data & methodology' },
        ].map((item) => (
          <span className={mode === item.key ? 'active' : ''} key={item.key}>
            <item.icon size={13} />
            {item.label}
          </span>
        ))}
        <div className="lp-mini-user">
          <span>AS</span>
          <small>
            Institutional representative
            <br />
            Sample workspace
          </small>
        </div>
      </aside>
      <div className="lp-render-main">
        <div className="lp-render-toolbar">
          <span>
            Workspace <i>/</i>{' '}
            {mode === 'overview'
              ? 'Overview'
              : mode === 'peers'
                ? 'Peer benchmarking'
                : 'Leadership brief'}
          </span>
          <span>
            <ShieldCheck size={11} />
            QS World University Rankings
          </span>
        </div>
        <div className="lp-render-body">
          <div className="lp-render-title">
            <div>
              <small>Your rankings, in perspective</small>
              <h3>
                {mode === 'overview'
                  ? 'Rankings overview'
                  : mode === 'peers'
                    ? 'Your peer landscape'
                    : 'Leadership brief'}
              </h3>
            </div>
            <span className="lp-render-export">
              <FileText size={12} />
              Export report
            </span>
          </div>
          <div className="lp-render-filter">
            <div>
              <small>Selected institution</small>
              <strong>American University of Sharjah</strong>
            </div>
            <span>United Arab Emirates</span>
            <b>
              QS 2027
              <ChevronDown size={12} />
            </b>
          </div>
          {mode === 'overview' ? (
            <>
              <div className="lp-render-metrics">
                <div>
                  <small>World ranking</small>
                  <strong>{current.label}</strong>
                  <span>QS {edition}</span>
                </div>
                <div>
                  <small>Since previous edition</small>
                  <strong className="positive">+{move?.lo}</strong>
                  <span>Places gained</span>
                </div>
                <div>
                  <small>Within your peer group</small>
                  <strong>
                    {standing.bestPos}
                    <em> / {standing.size}</em>
                  </strong>
                  <span>Selected institutions</span>
                </div>
              </div>
              <div className="lp-render-chart">
                <h4>Your trajectory</h4>
                <Trajectory ids={[focus, ...peers]} edition={edition} />
              </div>
            </>
          ) : mode === 'peers' ? (
            <div className="lp-render-peers">
              <div className="lp-render-search">
                <Search size={13} />
                Find your next meaningful comparison
              </div>
              {matches.map((match: any) => (
                <div key={match.id}>
                  <span className="lp-render-peer-avatar">
                    {index.institution(match.id).short.slice(0, 2)}
                  </span>
                  <div>
                    <strong>{index.institution(match.id).name}</strong>
                    <small>
                      {index.institution(match.id).country} · {Math.round(match.coverage * 100)}%
                      evidence coverage
                    </small>
                  </div>
                  <b>
                    {Math.round(match.score * 100)}%<small>similarity</small>
                  </b>
                  <span className="lp-render-selected">
                    <Check size={12} />
                    Selected
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="lp-render-brief">
              <span>QS 2027 · Leadership brief</span>
              <h4>American University of Sharjah</h4>
              <p>
                American University of Sharjah is ranked {current.label} in the QS World University
                Rankings 2027.
              </p>
              <div>
                <Check size={13} />
                Since 2026: up {move?.lo} places.
              </div>
              <div>
                <Check size={13} />
                Position {standing.bestPos} in the selected peer group of {standing.size}.
              </div>
              <div>
                <Target size={13} />
                Top 200 by QS 2030 · illustrative demo target.
              </div>
              <small>Overall rank only. Indicator scores are needed to investigate causes.</small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
