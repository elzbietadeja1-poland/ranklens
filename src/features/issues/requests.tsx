'use client';
import { useState } from 'react';
import { W, index } from '@/lib/rankings';
import { useWorkspace } from '@/features/workspace/workspace-provider';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
import { Empty } from '@/components/ui/empty';
export function UniversityRequest() {
  const { s, change } = useWorkspace();
  const [name, setName] = useState(''),
    [email, setEmail] = useState('');
  return (
    <details className="university-request">
      <summary>My university isn’t listed</summary>
      <p>
        The sample covers 32 institutions. Request another institution for a future data update.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change((d) => {
            W.requestInstitution(
              d,
              { name, contact: email, reason: 'Requested from institution selector' },
              index.all(),
            );
          }, 'Institution request recorded.');
        }}
      >
        <label>
          University name
          <input required minLength={3} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {(!s.account || s.account.role === 'guest') && (
          <label>
            Contact email
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        <button>Request institution</button>
      </form>
    </details>
  );
}
export function FeatureRequests() {
  const { s, change } = useWorkspace(),
    [title, setTitle] = useState(''),
    [useCase, setUseCase] = useState(''),
    admin = W.role(s).review;
  return (
    <>
      <Panel title="Product requests">
        <form
          className="panel-body form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            change((d) => {
              W.createRequest(d, { title, useCase });
            }, 'Product request recorded.');
          }}
        >
          <label>
            Request title
            <input
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            How would this help?
            <input
              required
              minLength={10}
              value={useCase}
              onChange={(e) => setUseCase(e.target.value)}
            />
          </label>
          <button>Create request</button>
        </form>
        <div className="panel-body">
          {[...s.requests]
            .sort((a, b) => b.votes.length - a.votes.length)
            .map((r) => (
              <article className="issue" key={r.id}>
                <div className="issue-heading">
                  <strong>{r.title}</strong>
                  <Badge>{r.status}</Badge>
                  <button onClick={() => change((d) => W.voteRequest(d, r.id))}>
                    {r.votes.includes(s.account.id) ? 'Remove vote' : 'Vote'} · {r.votes.length}
                  </button>
                </div>
                <p>{r.useCase}</p>
                {admin && (
                  <select
                    aria-label={'Request status ' + r.title}
                    value={r.status}
                    onChange={(e) =>
                      change(
                        (d) => W.setRequestStatus(d, r.id, e.target.value),
                        'Request status updated.',
                      )
                    }
                  >
                    {W.REQUEST_STATUSES.map((v: string) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                )}
              </article>
            ))}
          {s.requests.length === 0 && (
            <Empty>No product requests yet. Explain a use case to suggest an improvement.</Empty>
          )}
        </div>
      </Panel>
      {admin && (
        <Panel title="Institution requests">
          <div className="panel-body">
            {s.instRequests.map((r) => (
              <article className="issue" key={r.id}>
                <h3>{r.name}</h3>
                <p>{r.requesters.length} requester(s)</p>
                <select
                  aria-label={'Institution status ' + r.name}
                  value={r.status}
                  onChange={(e) =>
                    change(
                      (d) => W.setInstitutionRequestStatus(d, r.id, e.target.value),
                      'Institution request updated.',
                    )
                  }
                >
                  {W.INST_REQUEST_STATUSES.map((v: string) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </article>
            ))}
            {s.instRequests.length === 0 && <Empty>No institution requests yet.</Empty>}
          </div>
        </Panel>
      )}
    </>
  );
}
