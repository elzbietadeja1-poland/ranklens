'use client';
import { useState } from 'react';
import {
  BarChart3,
  ChartNoAxesCombined,
  Users,
  FileText,
  ShieldCheck,
  Check,
  Play,
  Menu,
  X,
  Target,
  Database,
  ChevronDown,
  Globe,
  Search,
  CheckCheck,
} from 'lucide-react';
import { index } from '@/lib/rankings';
import { ProductRender } from './product-preview';
import { ReportRender } from './report-preview';
import './landing.css';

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
export default function Landing() {
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState<'overview' | 'peers' | 'brief'>('overview');
  return (
    <div className="lp">
      <a className="lp-skip" href="#product">
        Skip to product
      </a>
      <header className="lp-nav">
        <a className="lp-brand" href="/" aria-label="RankLens home">
          <span className="lp-mark">
            <i />
            <i />
            <i />
          </span>
          RankLens
        </a>
        <nav className={menu ? 'lp-links is-open' : 'lp-links'} aria-label="Website navigation">
          <a href="#product" onClick={() => setMenu(false)}>
            Product
          </a>
          <a href="#method" onClick={() => setMenu(false)}>
            Our approach
          </a>
          <a href="#questions" onClick={() => setMenu(false)}>
            Questions
          </a>
        </nav>
        <a className="lp-nav-cta" href={workspaceUrl}>
          Open workspace
        </a>
        <button
          className="lp-menu"
          aria-label={menu ? 'Close website menu' : 'Open website menu'}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>
      <main>
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-hero-copy">
            <span className="lp-audience">
              <span />A clearer perspective for university teams
            </span>
            <h1 id="hero-title">
              Know where you stand.
              <br />
              Decide what comes next.
            </h1>
            <p>
              Bring your ranking, your peers and your next leadership conversation into focus. One
              considered workspace, grounded in published data.
            </p>
            <div className="lp-hero-actions">
              <a className="lp-cta" href={demoUrl}>
                <Play size={16} fill="currentColor" />
                Try the live demo
              </a>
              <a className="lp-secondary" href={workspaceUrl}>
                Choose your university
              </a>
            </div>
            <div className="lp-no-setup">
              <Check size={14} />
              No sign-up needed <span />
              <Check size={14} />
              Published QS data
            </div>
          </div>
          <div className="lp-stage">
            <div className="lp-stage-light" />
            <div className="lp-device">
              <div className="lp-device-camera" />
              <div className="lp-device-screen">
                <ProductRender mode={active} />
              </div>
              <div className="lp-device-edge" />
            </div>
            <ReportRender />
            <div className="lp-source-float">
              <span className="lp-source-icon">
                <ShieldCheck size={21} />
              </span>
              <div>
                <strong>Evidence, always in view.</strong>
                <span>
                  Published label <b>{current.label}</b>
                  <CheckCheck size={14} />
                </span>
                <small>QS 2027 · Source linked</small>
              </div>
            </div>
          </div>
          <div className="lp-preview-controls">
            <div role="tablist" aria-label="Product preview">
              {(
                [
                  { id: 'overview', name: 'The bigger picture', icon: BarChart3 },
                  { id: 'peers', name: 'Your peer landscape', icon: Users },
                  { id: 'brief', name: 'The leadership story', icon: FileText },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  id={'preview-' + item.id}
                  role="tab"
                  aria-selected={active === item.id}
                  aria-controls="product-preview"
                  tabIndex={active === item.id ? 0 : -1}
                  onKeyDown={(event) => {
                    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                      event.preventDefault();
                      const ids = ['overview', 'peers', 'brief'] as const;
                      const i = ids.indexOf(active);
                      const next =
                        event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? 2
                            : (i + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
                      setActive(ids[next]);
                      document.getElementById('preview-' + ids[next])?.focus();
                    }
                  }}
                  onClick={() => setActive(item.id)}
                >
                  <item.icon size={16} />
                  {item.name}
                </button>
              ))}
            </div>
            <p>Product illustrations use the current 32-institution sample.</p>
          </div>
        </section>
        <section className="lp-data-strip" aria-label="Dataset scope">
          <span>
            A focused starting point.
            <br />
            <strong>A consistent way to see it.</strong>
          </span>
          <div>
            <b>32</b>
            <span>institutions in the sample</span>
          </div>
          <div>
            <b>2024–2027</b>
            <span>QS ranking editions</span>
          </div>
          <div>
            <b>128</b>
            <span>published observations</span>
          </div>
        </section>
        <section className="lp-product-section lp-container" id="product">
          <div className="lp-section-intro">
            <span className="lp-section-note">Built around your questions</span>
            <h2>
              Less time assembling.
              <br />
              More room to think.
            </h2>
            <p>
              Each edition brings another table. RankLens gives those numbers a shared context, so
              your team can spend its time on the decisions that follow.
            </p>
            <a className="lp-text-link" href={demoUrl}>
              Explore a ready-made comparison <Play size={14} />
            </a>
          </div>
          <div className="lp-question-list">
            {[
              {
                icon: BarChart3,
                title: 'Where do we stand?',
                text: 'See your published position, your place in the peer group and the evidence behind every rank.',
              },
              {
                icon: ChartNoAxesCombined,
                title: 'How have we changed?',
                text: 'Follow your trajectory across editions, with clear distinctions between exact positions and ranking bands.',
              },
              {
                icon: Users,
                title: 'Who should we compare with?',
                text: 'Choose strategic peers with explainable suggestions based on ranking, size, ownership and region.',
              },
              {
                icon: FileText,
                title: 'What do we tell leadership?',
                text: 'Take a consistent briefing into the conversation, with a one-page PDF, sources and clear caveats.',
              },
            ].map((item) => (
              <article key={item.title}>
                <span>
                  <item.icon size={21} />
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="lp-peer-section lp-container">
          <div className="lp-peer-art" aria-label="Illustration of explainable peer suggestions">
            <div className="lp-orbit lp-orbit-one" />
            <div className="lp-orbit lp-orbit-two" />
            <div className="lp-peer-focus">
              <span>AUS</span>
              <div>
                <strong>Your institution</strong>
                <small>American University of Sharjah</small>
              </div>
            </div>
            <div className="lp-peer-stack">
              {matches.map((match: any, i: number) => {
                const institution = index.institution(match.id);
                return (
                  <div className={'lp-peer-render peer-position-' + i} key={match.id}>
                    <div className="lp-peer-monogram">{institution.short.slice(0, 2)}</div>
                    <div>
                      <strong>{institution.name}</strong>
                      <small>{institution.country}</small>
                    </div>
                    <div className="lp-match">
                      <b>{Math.round(match.score * 100)}%</b>
                      <small>match</small>
                    </div>
                    <div className="lp-match-meter">
                      <span style={{ width: match.score * 100 + '%' }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <span className="lp-art-caption">
              Illustrative suggestions · QS 2027 · default weights
            </span>
          </div>
          <div className="lp-section-intro">
            <span className="lp-section-note">Context makes the comparison</span>
            <h2>
              Your peers.
              <br />
              Your perspective.
            </h2>
            <p>
              A useful benchmark starts with the right institutions. Explore the reasoning behind
              each suggestion, adjust the weights and build a group that fits your strategy.
            </p>
            <ul className="lp-check-list">
              <li>
                <Check size={17} />
                Explainable similarity scores
              </li>
              <li>
                <Check size={17} />
                Evidence coverage alongside every match
              </li>
              <li>
                <Check size={17} />
                Your choice of up to five peers, depending on role
              </li>
            </ul>
            <a className="lp-secondary" href={demoUrl}>
              Build a peer group
            </a>
          </div>
        </section>
        <section className="lp-method" id="method">
          <div className="lp-container lp-method-inner">
            <div className="lp-method-heading">
              <span className="lp-section-note">Clarity includes the caveats</span>
              <h2>
                Every insight starts
                <br />
                with a published fact.
              </h2>
              <p>
                Confidence comes from knowing what the data says, where it came from and where its
                limits are.
              </p>
            </div>
            <div className="lp-proof">
              <div className="lp-proof-header">
                <ShieldCheck size={20} />
                <span>Published ranking record</span>
                <span className="lp-proof-edition">QS 2027</span>
              </div>
              <div className="lp-proof-rank">
                <span>{current.label}</span>
                <div>
                  <strong>American University of Sharjah</strong>
                  <small>Published tied position</small>
                </div>
              </div>
              <dl>
                <div>
                  <dt>Source</dt>
                  <dd>QS institution profile</dd>
                </div>
                <div>
                  <dt>Retrieved</dt>
                  <dd>{index.observation(focus, edition)?.retrieved}</dd>
                </div>
                <div>
                  <dt>Record</dt>
                  <dd>Exact rank · tie preserved</dd>
                </div>
              </dl>
              <span className="lp-proof-bottom">
                <Check size={15} />A source behind every observation
              </span>
            </div>
            <div className="lp-method-principles">
              <article>
                <Database size={20} />
                <h3>Traceable at the source</h3>
                <p>
                  Inspect published labels, source links and retrieval dates directly from the
                  workspace.
                </p>
              </article>
              <article>
                <ChartNoAxesCombined size={20} />
                <h3>Honest about uncertainty</h3>
                <p>
                  Published bands remain intervals. Missing values stay missing. Every comparison
                  respects those limits.
                </p>
              </article>
              <article>
                <FileText size={20} />
                <h3>Consistent by design</h3>
                <p>
                  The same selections produce the same briefing. Conclusions come from explicit
                  analytical rules.
                </p>
              </article>
            </div>
          </div>
        </section>
        <section className="lp-workflow lp-container">
          <div className="lp-workflow-copy">
            <span className="lp-section-note">Ready for the next conversation</span>
            <h2>
              From the full picture
              <br />
              to the one-page story.
            </h2>
            <p>
              Bring the essentials together: your position, trajectory, peer comparison and
              questions worth discussing. Export a clear PDF with the sources close at hand.
            </p>
            <div className="lp-delivery-options">
              <span>
                <Globe size={18} />
                <strong>In your browser</strong>
                <small>Open a workspace and explore.</small>
              </span>
              <span>
                <FileText size={18} />
                <strong>Ready to share</strong>
                <small>Export a clear, one-page PDF.</small>
              </span>
            </div>
            <a className="lp-text-link" href={demoUrl}>
              See the briefing in the demo <Play size={14} />
            </a>
          </div>
          <div className="lp-report-scene">
            <div className="lp-report-shadow" />
            <ReportRender large />
            <div className="lp-export-stamp">
              <FileText size={21} />
              <span>
                <strong>One page. The essentials.</strong>
                <small>Chart, comparison and published sources.</small>
              </span>
              <Check size={17} />
            </div>
          </div>
        </section>
        <section className="lp-faq lp-container" id="questions">
          <div>
            <span className="lp-section-note">A few useful details</span>
            <h2>Before you explore.</h2>
            <p>A small product with a clear scope.</p>
          </div>
          <div className="lp-faq-list">
            {[
              {
                q: 'Can I try it without an account?',
                a: 'Yes. The live demo opens a prepared comparison with no sign-up. It uses published QS ranks and an explicitly illustrative strategic target. Demo changes are temporary and do not overwrite your saved workspace.',
              },
              {
                q: 'Which rankings and universities are included?',
                a: 'This prototype contains a curated sample of 32 institutions across QS World University Rankings 2024–2027. You can choose any institution in that sample and request additions from the setup screen. It is not the full global ranking.',
              },
              {
                q: 'Does RankLens explain why a rank changed?',
                a: 'It shows observed changes, relative movement and gaps. QS indicator scores are not in the supplied dataset, so the product does not attribute causes to those changes.',
              },
              {
                q: 'How are accounts and institutional data handled?',
                a: 'This is an interactive prototype. Roles are simulated. Your workspace is stored in this browser on your device. Shared comparison links contain only public ranking selections. Shared accounts and server-enforced access are not provided. Do not enter confidential data.',
              },
              {
                q: 'What can I export?',
                a: 'Eligible roles can export comparison data to CSV and a one-page leadership PDF with a chart, peer table, caveats and clickable source links. Guests and students can explore the data with role-based limits.',
              },
            ].map((item) => (
              <details key={item.q}>
                <summary>
                  {item.q}
                  <ChevronDown size={18} />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="lp-final">
          <div className="lp-final-symbol" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <h2>
            A better perspective
            <br />
            starts with your institution.
          </h2>
          <p>
            Open the demo. Explore the evidence.
            <br />
            Bring a clearer story to your next conversation.
          </p>
          <div className="lp-hero-actions">
            <a className="lp-cta" href={demoUrl}>
              <Play size={16} fill="currentColor" />
              Try the live demo
            </a>
            <a className="lp-secondary" href={workspaceUrl}>
              Open your workspace
            </a>
          </div>
        </section>
      </main>
      <footer className="lp-footer">
        <div>
          <a className="lp-brand" href="/" aria-label="RankLens home">
            <span className="lp-mark">
              <i />
              <i />
              <i />
            </span>
            RankLens
          </a>
          <p>Rankings intelligence, in perspective.</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#product">Product</a>
          <a href="#method">Our approach</a>
          <a href="#questions">Questions</a>
          <a href={workspaceUrl}>Workspace</a>
        </nav>
        <div className="lp-footer-bottom">
          <span>Interactive prototype · QS 2024–2027</span>
          <span>Independent prototype. Not affiliated with QS.</span>
        </div>
      </footer>
    </div>
  );
}
