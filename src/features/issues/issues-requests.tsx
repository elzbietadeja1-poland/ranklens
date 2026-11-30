'use client';
import { useState, type FormEvent } from 'react';
import { Plus, Check, Download, Search, Info } from 'lucide-react';
import { RL, RLI, W, index, defaults } from '@/lib/rankings';
import { useWorkspace } from '@/features/workspace/workspace-provider';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
import { PeerTable } from '@/components/rankings/peer-table';
import { Empty } from '@/components/ui/empty';
import { FeatureRequests } from '@/features/issues/requests';
type ContextProps = { focus: string; edition: number };
export function Issues({ focus, edition }: ContextProps) {
  const { s, change } = useWorkspace(),
    [description, setDescription] = useState(''),
    [parameter, setParameter] = useState('QS rank ' + edition),
    [category, setCategory] = useState('Data discrepancy'),
    [contact, setContact] = useState(''),
    [severity, setSeverity] = useState('Medium'),
    [filter, setFilter] = useState('All');
  const admin = W.role(s).review;
  return (
    <>
      <Panel title="Report a discrepancy or request data">
        <form
          className="panel-body form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            change((d) => {
              W.createIssue(d, {
                institution: focus,
                edition,
                parameter,
                category,
                severity,
                description,
                contact,
                published: index.rank(focus, edition)?.label,
              });
            }, 'Report recorded.');
          }}
        >
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Data discrepancy</option>
              <option>Missing data</option>
              <option>Feature request</option>
            </select>
          </label>
          <label>
            Parameter
            <input required value={parameter} onChange={(e) => setParameter(e.target.value)} />
          </label>
          <label>
            Severity
            <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
              {W.SEVERITIES.map((v: string) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {s.account.role === 'guest' && (
            <label>
              Your email
              <input
                type="email"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>
          )}
          <label className="full">
            What should we investigate?
            <textarea
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the discrepancy and the evidence available."
            />
          </label>
          <button className="primary">Record report</button>
        </form>
      </Panel>
      <Panel
        title={admin ? 'Administrator review queue' : 'Your reports'}
        aside={
          <select
            aria-label="Filter reports"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {['All', ...W.ISSUE_STATUSES, 'Withdrawn'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        }
      >
        <div className="panel-body">
          {s.issues
            .filter((it: any) => W.canSee(s, it) && (filter === 'All' || it.status === filter))
            .sort(
              (a: any, b: any) =>
                W.SEVERITIES.indexOf(b.severity) - W.SEVERITIES.indexOf(a.severity),
            )
            .map((it: any) => (
              <Issue key={it.id} issue={it} />
            ))}
          {!s.issues.some((it: any) => W.canSee(s, it)) && (
            <Empty>No reports yet. Reports will appear here with their review history.</Empty>
          )}
        </div>
      </Panel>
      <FeatureRequests />
      {admin && (
        <Panel title="Guest conversion funnel">
          <div className="panel-body">
            <p>
              {s.metrics.guestSessions} sessions · {s.metrics.guestComparisons} comparisons ·{' '}
              {s.metrics.registrations} free accounts
            </p>
            <p className="muted">Device-local prototype metrics.</p>
          </div>
        </Panel>
      )}
    </>
  );
}
function Issue({ issue: it }: { issue: any }) {
  const { s, change } = useWorkspace(),
    [text, setText] = useState(''),
    admin = W.role(s).review;
  return (
    <article className="issue">
      <div className="issue-heading">
        <strong>
          {it.id} · {it.parameter}
        </strong>
        <Badge>{it.status}</Badge>
        <Badge tone={it.severity === 'High' ? 'negative' : 'neutral'}>{it.severity}</Badge>
      </div>
      <p>{it.description}</p>
      <small>
        {index.institution(it.institution)?.name} · {it.createdBy}
      </small>
      {it.comments.map((c: any, n: number) => (
        <blockquote key={n}>
          <strong>{c.by}</strong>
          <p>{c.text}</p>
        </blockquote>
      ))}
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          change((d) => W.addComment(d, it.id, text), 'Comment recorded.');
          setText('');
        }}
      >
        <label className="grow">
          Comment or decision reason
          <input required minLength={2} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <button>Add comment</button>
      </form>
      {admin ? (
        <div className="actions">
          {W.ISSUE_STATUSES.filter((v: string) => v !== it.status).map((v: string) => (
            <button
              key={v}
              onClick={() => change((d) => W.setIssueStatus(d, it.id, v, text), 'Status updated.')}
            >
              {v}
            </button>
          ))}
        </div>
      ) : (
        W.isOwner(s, it) &&
        it.status === 'Open' && (
          <button onClick={() => change((d) => W.withdrawIssue(d, it.id), 'Report withdrawn.')}>
            Withdraw report
          </button>
        )
      )}
      <details>
        <summary>Review history</summary>
        {it.history.map((h: any, n: number) => (
          <p key={n}>
            {h.by}: {h.text}
          </p>
        ))}
      </details>
    </article>
  );
}
