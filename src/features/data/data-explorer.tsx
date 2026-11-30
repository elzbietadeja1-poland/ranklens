'use client';
import { useState, type FormEvent } from 'react';
import { Plus, Check, Download, Search, Info } from 'lucide-react';
import { RL, RLI, W, index, defaults } from '@/lib/rankings';
import { useWorkspace } from '@/features/workspace/workspace-provider';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
import { PeerTable } from '@/components/rankings/peer-table';
import { Empty } from '@/components/ui/empty';
type ContextProps = { focus: string; edition: number };
export function DataView({ focus, edition }: ContextProps) {
  const { s, change, notify } = useWorkspace(),
    q = RLI.quality(index, focus, s.issues),
    i = index.institution(focus),
    editable = W.role(s).verify && W.canEditInstitution(s, focus);
  const [values, setValues] = useState<Record<string, string>>({}),
    [period, setPeriod] = useState('');
  const fields = [
    { key: 'rank', label: 'QS rank ' + edition, value: index.rank(focus, edition)?.label },
    ...RLI.PROFILE_FIELDS.map((f: any) => ({ ...f, value: i.profile[f.key] })),
  ];
  return (
    <>
      <div className="two-columns">
        <Panel title="Data coverage">
          <div className="panel-body">
            <div className="coverage-value">
              {Math.round(q.score * 100)}
              <span>%</span>
            </div>
            <p>
              {q.have} of {q.total} core fields available · {q.bands} published bands
            </p>
            <p className="muted">
              Coverage measures availability, not independent verification of every value.
            </p>
          </div>
        </Panel>
        <Panel title="Source & provenance">
          <div className="panel-body">
            <h3>{i.name}</h3>
            <a href={i.sourceUrl} target="_blank" rel="noreferrer">
              Open published QS institution profile
            </a>
            <p>Retrieved: {i.profileRetrieved}</p>
            <p className="muted">Reporting period: {i.reportingPeriod || 'Not stated by source'}</p>
          </div>
        </Panel>
      </div>
      <Panel title="Published facts & internal verification">
        <div className="panel-body">
          <p>
            Internal figures are saved alongside the published record. They never overwrite source
            data.
          </p>
          {editable && (
            <label>
              Internal reporting period
              <input
                value={period}
                placeholder="e.g. Academic year 2025–2026"
                onChange={(e) => setPeriod(e.target.value)}
              />
            </label>
          )}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Published</th>
                <th>Internal figure</th>
                <th>Reconciliation</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => {
                const stored = s.internal[focus]?.[f.label]?.value ?? '',
                  value = values[f.label] ?? stored;
                const r = RL.reconcile(f.label, f.value, value, s.settings.tolerance / 100);
                return (
                  <tr key={f.key}>
                    <td>{f.label}</td>
                    <td>{f.value ?? 'Missing at source'}</td>
                    <td>
                      {editable ? (
                        <input
                          aria-label={'Internal ' + f.label}
                          value={value}
                          onChange={(e) => setValues({ ...values, [f.label]: e.target.value })}
                        />
                      ) : (
                        stored || '—'
                      )}
                    </td>
                    <td>
                      <Badge
                        tone={
                          r.kind === 'ahead'
                            ? 'positive'
                            : r.kind === 'behind'
                              ? 'negative'
                              : 'neutral'
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {editable && (
          <div className="panel-body actions">
            <button
              className="primary"
              onClick={() =>
                change((d) => {
                  fields.forEach((f) => {
                    if (values[f.label] !== undefined)
                      W.setInternal(d, focus, f.label, values[f.label], period, 'Entered in v2');
                  });
                }, 'Internal figures saved.')
              }
            >
              Save internal figures
            </button>
            <label className="file-button">
              Import CSV
              <input
                type="file"
                accept=".csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const rows = RL.parseCsv(await file.text());
                    change((d) => {
                      const result = W.importInternal(
                        d,
                        focus,
                        rows,
                        fields.map((f) => f.label),
                        period,
                      );
                      if (result.errors.length) throw Error(result.errors.join(' '));
                    }, 'CSV imported.');
                  } catch {
                    notify('Could not read the CSV file.');
                  }
                }}
              />
            </label>
            <small>Format: parameter,value · all-or-nothing validation</small>
          </div>
        )}
      </Panel>
      <Panel title="QS indicators">
        <div className="panel-body">
          <p>
            Indicator scores are not present in this dataset. Profile counts and ratios are not
            ranking indicator scores.
          </p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Indicator</th>
                <th>Methodology weight</th>
                <th>Availability</th>
              </tr>
            </thead>
            <tbody>
              {RLI.QS_INDICATORS.map((f: any) => (
                <tr key={f.key}>
                  <td>{f.name}</td>
                  <td>{f.weight}%</td>
                  <td>
                    <button
                      onClick={() =>
                        change((d) => {
                          W.createIssue(d, {
                            category: 'Missing data',
                            institution: focus,
                            edition,
                            parameter: f.name,
                            description: 'Request licensed indicator score: ' + f.name,
                            contact: s.account.email || '',
                          });
                        }, 'Data request recorded.')
                      }
                    >
                      Request data
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Missing-data register">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Institution</th>
                <th>Parameter</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {RLI.missingRegister(index)
                .filter((m: any) => m.category === 'Core field')
                .map((m: any, n: number) => (
                  <tr key={n}>
                    <td>{index.institution(m.institution).name}</td>
                    <td>{m.parameter}</td>
                    <td>{m.status}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="How the analysis works">
        <div className="methodology">
          <div>
            <h3>Published positions stay intact</h3>
            <p>
              Ties remain ties. Bands remain intervals. Overlapping bands do not establish which
              institution is ahead.
            </p>
          </div>
          <div>
            <h3>Change has a clear definition</h3>
            <p>
              Exact differences require two exact ranks. Historic pace uses a least-squares slope;
              volatility uses population standard deviation of exact ranks only.
            </p>
          </div>
          <div>
            <h3>Evidence has limits</h3>
            <p>
              This is a curated 32-institution sample. Overall ranking changes cannot establish
              their causes without indicator scores. Methodology weights are reference metadata, not
              reconstructed scores.
            </p>
          </div>
        </div>
      </Panel>
    </>
  );
}
