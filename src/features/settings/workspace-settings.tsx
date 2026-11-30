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
export function SettingsView() {
  const { s, change, download } = useWorkspace(),
    [weights, setWeights] = useState({ ...s.settings.weights }),
    [tolerance, setTolerance] = useState(s.settings.tolerance);
  return (
    <>
      <Panel title="Analytical calibration">
        <form
          className="panel-body"
          onSubmit={(e) => {
            e.preventDefault();
            change((d) => {
              if (!Object.values(weights).some((v) => Number(v) > 0))
                throw Error('At least one weight must be positive.');
              d.settings = { tolerance, weights };
            }, 'Calibration saved.');
          }}
        >
          <p>
            Adjust how peers are suggested and internal figures are reconciled. Ranking observations
            remain unchanged.
          </p>
          <div className="form-grid">
            {RLI.CRITERIA.map((c: any) => (
              <label key={c.key}>
                {c.label}
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  value={weights[c.key as keyof typeof weights]}
                  onChange={(e) => setWeights({ ...weights, [c.key]: +e.target.value })}
                />
              </label>
            ))}
            <label>
              Reconciliation tolerance (%)
              <input
                type="number"
                min="0"
                max="20"
                step="0.1"
                required
                value={tolerance}
                onChange={(e) => setTolerance(+e.target.value)}
              />
            </label>
          </div>
          <div className="actions">
            <button className="primary">Save calibration</button>
            <button
              type="button"
              onClick={() => {
                setWeights({ ...defaults.weights });
                setTolerance(defaults.tolerance);
              }}
            >
              Restore defaults
            </button>
          </div>
        </form>
      </Panel>
      <Panel title="Saved comparisons">
        <div className="panel-body">
          {s.saved
            .filter((c: any) => c.owner === s.account.id)
            .map((c: any) => (
              <div className="saved-comparison" key={c.id}>
                <span>
                  {index.institution(c.focus).name} · QS {c.edition} · {c.peers.length} peers
                </span>
                <button
                  onClick={() =>
                    change((d) => {
                      d.focus = c.focus;
                      d.edition = c.edition;
                      d.peers[c.focus] = c.peers;
                    }, 'Comparison restored. Choose Overview to view it.')
                  }
                >
                  Restore
                </button>
              </div>
            ))}
          {!s.saved.some((c: any) => c.owner === s.account.id) && (
            <Empty>Save a comparison from the top of any page to revisit it here.</Empty>
          )}
        </div>
      </Panel>
      <Panel title="Workspace & storage">
        <div className="panel-body">
          <p>
            Your prototype workspace is saved in this browser on this device using local storage.
            Shared accounts and server-enforced access are not provided in this prototype.
          </p>
          <button
            onClick={() =>
              download(
                'ranklens-workspace-backup.json',
                JSON.stringify({ version: 2, workspace: s }, null, 2),
              )
            }
          >
            <Download size={16} />
            Export workspace backup
          </button>
          <p className="muted">
            A production pilot requires SSO, tenant isolation, a server database and auditable
            access controls.
          </p>
        </div>
      </Panel>
    </>
  );
}
