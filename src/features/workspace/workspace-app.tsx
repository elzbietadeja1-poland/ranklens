'use client';
import { useState } from 'react';
import {
  BarChart3,
  ChartNoAxesCombined,
  Users,
  FileText,
  Target,
  Database,
  Settings,
  LogOut,
  Download,
  Bookmark,
  Layers,
  ShieldCheck,
  Check,
  Plus,
  Menu,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { RL, RLI, W, index, data } from '@/lib/rankings';
import { Provider, useWorkspace, startSession } from '@/features/workspace/workspace-provider';
import { UniversityRequest } from '@/features/issues/requests';
import { ShareComparison } from '@/features/comparisons/share-comparison';
import { Changes } from '@/features/comparisons/changes-summary';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
import { Trajectory } from '@/components/charts/ranking-trajectory';
import { PeerTable } from '@/components/rankings/peer-table';
import { RankLabel } from '@/components/rankings/rank-label';
import { Peers } from '@/features/benchmarking/peer-benchmarking';
import { Brief } from '@/features/brief/leadership-brief';
import { Targets } from '@/features/targets/strategic-targets';
import { DataView } from '@/features/data/data-explorer';
import { Issues } from '@/features/issues/issues-requests';
import { SettingsView } from '@/features/settings/workspace-settings';
import { Register } from '@/features/auth/demo-registration';
const navigation = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'trends', label: 'Historical trends', icon: ChartNoAxesCombined },
  { id: 'peers', label: 'Peer benchmarking', icon: Users },
  { id: 'brief', label: 'Leadership brief', icon: FileText },
  { id: 'targets', label: 'Strategic targets', icon: Target },
  { id: 'data', label: 'Data & methodology', icon: Database },
  { id: 'issues', label: 'Issues & requests', icon: Layers },
  { id: 'settings', label: 'Workspace settings', icon: Settings },
];
export default function WorkspaceApp() {
  return (
    <Provider>
      <Product />
    </Provider>
  );
}
function Product() {
  const { s, ready, change, notice, notify, download, startDemo, exitPreview } = useWorkspace();
  const [view, setView] = useState('overview'),
    [menu, setMenu] = useState(false),
    [register, setRegister] = useState(false);
  const role = W.role(s);
  if (!ready)
    return (
      <div className="loading">
        <Brand />
        <p>Opening your workspace…</p>
      </div>
    );
  if (!s.account)
    return (
      <>
        <Onboarding
          onDemo={() => {
            setView('overview');
            startDemo();
          }}
        />
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
      </>
    );
  const focus = s.focus || index.all()[0].id,
    edition = s.edition || 2027,
    inst = index.institution(focus),
    peers = (s.peers[focus] || []).slice(0, role.maxPeers);
  const allowed = navigation.filter(
    (n) => !(n.id === 'brief' && !role.brief) && !(n.id === 'targets' && role.targets === 'none'),
  );
  const current = allowed.find((n) => n.id === view) ? view : 'overview';
  async function exportCsv() {
    if (!role.export) {
      notify('CSV export is available to institutional accounts and analysts.');
      return;
    }
    if (W.exportsLeft(s) <= 0) {
      notify('Daily limit reached: 20 exports per account.');
      return;
    }
    if (
      await download(
        'ranklens-' + edition + '.csv',
        RL.toCsv(RL.exportRows(index, focus, peers, edition)),
      )
    )
      change((d) => {
        W.countExport(d);
      }, 'CSV exported.');
  }
  function navigate(id: string) {
    setView(id);
    setMenu(false);
  }
  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (menu ? 'open' : '')}>
        <Brand />
        <div className="workspace-label">Rankings workspace</div>
        <nav aria-label="Main navigation">
          {allowed.map((n) => (
            <button
              key={n.id}
              className={current === n.id ? 'active' : ''}
              onClick={() => navigate(n.id)}
            >
              <n.icon size={18} />
              {n.label}
              {n.id === 'issues' && W.unreadCount(s) > 0 && (
                <b className="count">{W.unreadCount(s)}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sample-note">
            <ShieldCheck size={18} />
            <span>
              Traceable by design<small>Published ranks. Clear evidence.</small>
            </span>
          </div>
          <button
            className="account"
            onClick={() =>
              s.demo || s.shared
                ? exitPreview()
                : change((d) => {
                    d.account = null;
                  }, 'Choose another demo role.')
            }
          >
            <span className="avatar">{s.account.role.slice(0, 2)}</span>
            <span>
              {role.label}
              <small>Demo workspace</small>
            </span>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-toggle"
            aria-label="Toggle navigation"
            onClick={() => setMenu(!menu)}
          >
            <Menu size={21} />
          </button>
          <span>
            Workspace <span className="slash">/</span>{' '}
            <strong>{navigation.find((n) => n.id === current)?.label}</strong>
          </span>
          <Badge>QS World University Rankings</Badge>
          <a href="/" className="workspace-home">
            RankLens home
          </a>
        </header>
        <div className="content">
          {(s.demo || s.shared) && (
            <section
              className="preview-banner"
              aria-label={s.demo ? 'Sample demo workspace' : 'Shared comparison'}
            >
              <div>
                <strong>{s.demo ? 'Sample workspace' : 'Shared comparison'}</strong>
                <p>
                  {s.demo
                    ? 'Published QS ranks with an illustrative Top 200 by 2030 target. Changes are temporary.'
                    : 'Public ranking data only. This view does not change your saved workspace.'}
                </p>
              </div>
              <div className="actions">
                {s.demo && (
                  <button
                    onClick={() => {
                      setView('overview');
                      startDemo();
                    }}
                  >
                    Reset demo
                  </button>
                )}
                <button
                  onClick={() => {
                    setView('overview');
                    exitPreview();
                  }}
                >
                  {s.demo ? 'Exit demo' : 'Close shared comparison'}
                </button>
              </div>
            </section>
          )}
          <div className="page-heading">
            <div>
              <p className="subtle">Your rankings, in perspective</p>
              <h1>{navigation.find((n) => n.id === current)?.label}</h1>
            </div>
            <div className="actions">
              <ShareComparison focus={focus} peers={peers} edition={edition} />
              {W.canSave(s) ? (
                <button
                  onClick={() =>
                    change((d) => {
                      W.saveComparison(d, focus, peers, edition);
                    }, 'Comparison saved.')
                  }
                >
                  <Bookmark size={16} />
                  Save comparison
                </button>
              ) : (
                <button onClick={() => setRegister(true)}>
                  <Bookmark size={16} />
                  Create free account
                </button>
              )}
              <button
                className="primary"
                disabled={!role.export}
                title={
                  !role.export
                    ? 'Export is available to analysts and institutional roles'
                    : undefined
                }
                onClick={exportCsv}
              >
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </div>
          <div className="selection-bar">
            <label className="institution-selector">
              <span>Selected institution</span>
              <select
                aria-label="Selected institution"
                value={focus}
                onChange={(e) =>
                  change((d) => {
                    d.focus = e.target.value;
                  })
                }
              >
                {index.all().map((i: any) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="selection-country">
              {inst.country}
              <small>{inst.region}</small>
            </div>
            <label>
              <span>Ranking edition</span>
              <select
                aria-label="Ranking edition"
                value={edition}
                onChange={(e) =>
                  change((d) => {
                    d.edition = +e.target.value;
                  })
                }
              >
                {index.editions.map((e: number) => (
                  <option key={e} value={e}>
                    QS {e}
                  </option>
                ))}
              </select>
            </label>
            <button className="text-button" onClick={() => navigate('peers')}>
              <SlidersHorizontal size={17} />
              {peers.length} / {role.maxPeers} peers
            </button>
          </div>
          {current === 'overview' && (
            <Overview focus={focus} peers={peers} edition={edition} go={navigate} />
          )}
          {current === 'trends' && (
            <>
              <Panel
                title="Ranking trajectory"
                aside={
                  <Badge>
                    {index.editions[0]}–{edition}
                  </Badge>
                }
              >
                <Trajectory ids={[focus, ...peers]} edition={edition} />
              </Panel>
              <Panel title="Edition-by-edition record">
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Institution</th>
                        {index.editions
                          .filter((e: number) => e <= edition)
                          .map((e: number) => (
                            <th key={e}>QS {e}</th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[focus, ...peers].map((id) => (
                        <tr key={id}>
                          <td>{index.institution(id).name}</td>
                          {index.editions
                            .filter((e: number) => e <= edition)
                            .map((e: number) => (
                              <td key={e}>
                                <RankLabel rank={index.rank(id, e)} institution={id} edition={e} />
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}
          {current === 'peers' && <Peers focus={focus} peers={peers} edition={edition} />}
          {current === 'brief' && <Brief focus={focus} peers={peers} edition={edition} />}
          {current === 'targets' && <Targets focus={focus} edition={edition} />}
          {current === 'data' && <DataView focus={focus} edition={edition} />}
          {current === 'issues' && <Issues focus={focus} edition={edition} />}
          {current === 'settings' && <SettingsView />}
          <footer>
            <span>
              RankLens <span className="footer-separator">/</span> Rankings intelligence
            </span>
            <span>Curated sample · 32 institutions · QS 2024–2027</span>
          </footer>
        </div>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
        </div>
      )}
      {register && (
        <div className="modal-backdrop">
          <div className="modal">
            <button
              className="close"
              aria-label="Close registration"
              onClick={() => setRegister(false)}
            >
              ×
            </button>
            <Register done={() => setRegister(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <span />
        <span />
        <span />
      </span>
      RankLens<span className="version">2</span>
    </div>
  );
}
function Onboarding({ onDemo }: { onDemo: () => void }) {
  const { change } = useWorkspace();
  const [home, setHome] = useState(''),
    [role, setRole] = useState('rep'),
    [seat, setSeat] = useState('President');
  return (
    <div className="onboarding">
      <section className="welcome">
        <Brand />
        <div className="welcome-copy">
          <div className="welcome-rule" />
          <h1>
            A clearer view
            <br />
            of where you stand.
          </h1>
          <p>
            Turn university rankings into a consistent story. Understand your position, find your
            peers, and bring evidence to the next decision.
          </p>
          <div className="welcome-facts">
            <span>
              <b>32</b>institutions
            </span>
            <span>
              <b>4</b>QS editions
            </span>
            <span>
              <b>128</b>published ranks
            </span>
          </div>
        </div>
        <p className="welcome-bottom">
          Built for institutional strategy. Grounded in published data.
        </p>
      </section>
      <section className="onboarding-form">
        <div className="setup">
          <a className="setup-home" href="/">
            RankLens home
          </a>
          <Badge tone="positive">Rankings intelligence</Badge>
          <h2>Make it your perspective.</h2>
          <p>Choose your institution and role to open a tailored workspace.</p>
          <div className="demo-entry">
            <button className="primary wide" onClick={onDemo}>
              Try a demo
            </button>
            <p>
              A ready-to-explore university, peer group and illustrative strategic target. No setup
              needed.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change((d) => {
                startSession(d, role, home, seat);
                const id = d.focus;
                d.peers[id] ??= RLI.suggestPeers(
                  index,
                  id,
                  d.edition,
                  d.criteria,
                  [],
                  W.ROLES[role].maxPeers,
                  d.settings.weights,
                ).map((p: any) => p.id);
              });
            }}
          >
            <label>
              Your university
              <select
                required={W.ROLES[role].needsHome}
                value={home}
                onChange={(e) => setHome(e.target.value)}
              >
                <option value="">Select an institution</option>
                {index.all().map((i: any) => (
                  <option value={i.id} key={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Your role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {Object.entries(W.ROLES)
                  .filter(([k]) => !['admin', 'visitor', 'guest'].includes(k))
                  .map(([k, r]: any) => (
                    <option key={k} value={k}>
                      {r.label}
                    </option>
                  ))}
              </select>
            </label>
            {role === 'leadership' && (
              <label>
                Leadership seat
                <select value={seat} onChange={(e) => setSeat(e.target.value)}>
                  {W.SEATS.map((v: string) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="primary wide">Open workspace</button>
          </form>
          <button
            className="guest-link"
            onClick={() => change((d) => startSession(d, 'guest', home))}
          >
            Explore without signing in
          </button>
          <UniversityRequest />
          <div className="demo-notice">
            <ShieldCheck size={19} />
            <p>
              This is an interactive prototype. Roles are simulated and your workspace is stored on
              this device. No password or confidential data is needed.
            </p>
          </div>
          <details>
            <summary>Platform administrator demo</summary>
            <button onClick={() => change((d) => startSession(d, 'admin', home))}>
              Open administrator workspace
            </button>
          </details>
        </div>
      </section>
    </div>
  );
}
function Overview({
  focus,
  peers,
  edition,
  go,
}: {
  focus: string;
  peers: string[];
  edition: number;
  go: (view: string) => void;
}) {
  const { s } = useWorkspace(),
    cur = index.rank(focus, edition),
    previous = index.editions.filter((e: number) => e < edition).at(-1),
    m = previous ? RL.movement(index.rank(focus, previous), cur) : null,
    standing = RL.groupStanding(index, focus, peers, edition),
    pace = RL.historicPace(index, focus, edition),
    brief = RLI.brief(index, focus, peers, edition, s.targets[focus]);
  return (
    <>
      <div className="metrics">
        <div>
          <span>World ranking</span>
          <strong>
            <RankLabel rank={cur} institution={focus} edition={edition} />
          </strong>
          <small>QS World University Rankings {edition}</small>
        </div>
        <div>
          <span>Since previous edition</span>
          <strong className={m?.dir === 'up' ? 'green' : ''}>
            {m?.exact
              ? (m.dir === 'up' ? '+' : m.dir === 'down' ? '−' : '') + Math.abs(m.lo)
              : !m
                ? '—'
                : m.sameBand
                  ? 'Same band'
                  : m.dir === 'unclear'
                    ? 'Unclear'
                    : RL.fmtInterval(m)}
          </strong>
          <small>{m ? RL.describeMovement(m) : 'No earlier edition available'}</small>
        </div>
        <div>
          <span>Within your peer group</span>
          <strong>
            {peers.length
              ? standing.bestPos === standing.worstPos
                ? standing.bestPos
                : `${standing.bestPos}–${standing.worstPos}`
              : '—'}
            <em>{peers.length ? ` / ${standing.size}` : ''}</em>
          </strong>
          <small>
            {peers.length
              ? 'Position among selected institutions'
              : 'Add peers to establish your benchmark'}
          </small>
        </div>
        <div>
          <span>Historic pace</span>
          <strong>
            {pace.perYear == null ? '—' : (pace.perYear > 0 ? '+' : '') + pace.perYear.toFixed(1)}
            <em> / edition</em>
          </strong>
          <small>Places gained · exact observations only</small>
        </div>
      </div>
      <Changes focus={focus} peers={peers} edition={edition} />
      <div className="overview-grid">
        <Panel
          title="Your trajectory"
          aside={
            <button className="text-button" onClick={() => go('trends')}>
              View history
            </button>
          }
        >
          <Trajectory ids={[focus, ...peers]} edition={edition} />
        </Panel>
        <section className="insight-panel">
          <div className="insight-icon">
            <FileText size={23} />
          </div>
          <h2>The leadership takeaway</h2>
          <p className="insight-headline">{brief.headline}</p>
          <p>{brief.points[0]}</p>
          {brief.points[1] && <p>{brief.points[1]}</p>}
          <div className="insight-bottom">
            <span>Consistent, rule-based analysis</span>
            {W.role(s).brief && <button onClick={() => go('brief')}>Read leadership brief</button>}
          </div>
        </section>
      </div>
      <Panel
        title="Your competitive landscape"
        aside={
          <button className="text-button" onClick={() => go('peers')}>
            Manage peers
          </button>
        }
      >
        <PeerTable focus={focus} peers={peers} edition={edition} />
      </Panel>
      <div className="source-note">
        <ShieldCheck size={18} />
        <span>
          Every rank links back to a source. Missing data stays missing; published bands stay
          intervals.{' '}
          <button className="inline-link" onClick={() => go('data')}>
            View methodology
          </button>
        </span>
      </div>
    </>
  );
}
