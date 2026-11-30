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
export function Peers({ focus, edition, peers }: ContextProps & { peers: string[] }) {
  const { s, change } = useWorkspace(),
    [query, setQuery] = useState(''),
    role = W.role(s),
    suggestions = RLI.suggestPeers(index, focus, edition, s.criteria, [], 32, s.settings.weights);
  function toggle(id: string) {
    change((d) => {
      const list = d.peers[focus] || [];
      if (list.includes(id)) d.peers[focus] = list.filter((v: string) => v !== id);
      else {
        if (list.length >= role.maxPeers)
          throw Error(
            `Your role allows up to ${role.maxPeers} peers. Remove one before adding another.`,
          );
        d.peers[focus] = [...list, id];
      }
      if (d.account.role === 'guest') d.metrics.guestComparisons++;
    });
  }
  return (
    <>
      <Panel
        title="Build a meaningful comparison"
        aside={
          <Badge>
            {peers.length} of {role.maxPeers} peers selected
          </Badge>
        }
      >
        <div className="panel-body">
          <p>
            Suggestions balance ranking proximity, size, ownership and region. Choose the
            institutions that fit your strategic context.
          </p>
          <div className="filter-row">
            {RLI.CRITERIA.map((c: any) => (
              <label className="checkbox" key={c.key}>
                <input
                  type="checkbox"
                  checked={!!s.criteria[c.key]}
                  onChange={(e) =>
                    change((d) => {
                      d.criteria[c.key] = e.target.checked;
                    })
                  }
                />
                {c.label}{' '}
                <span>{s.settings.weights[c.key as keyof typeof s.settings.weights]}</span>
              </label>
            ))}
          </div>
          <label className="search-box">
            <Search size={18} />
            <input
              aria-label="Search peers"
              placeholder="Search institutions or countries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="peer-candidates">
          {suggestions
            .filter((p: any) => {
              const i = index.institution(p.id);
              return `${i.name} ${i.country}`.toLowerCase().includes(query.toLowerCase());
            })
            .map((p: any) => {
              const i = index.institution(p.id),
                selected = peers.includes(p.id);
              return (
                <div className="peer-candidate" key={p.id}>
                  <div className="institution-monogram">{i.short.slice(0, 2)}</div>
                  <div className="candidate-name">
                    <strong>{i.name}</strong>
                    <small>
                      {i.country} · QS {index.rank(p.id, edition)?.label ?? '—'}
                    </small>
                    <details>
                      <summary>Why this suggestion?</summary>
                      {p.parts.map((part: any) => (
                        <p key={part.key}>
                          {part.label}:{' '}
                          {part.value == null
                            ? 'Not available'
                            : Math.round(part.value * 100) + '% similarity'}{' '}
                          · weight {part.weight}
                        </p>
                      ))}
                    </details>
                  </div>
                  <div className="match">
                    <strong>{Math.round(p.score * 100)}%</strong>
                    <small>{Math.round(p.coverage * 100)}% evidence coverage</small>
                  </div>
                  <button
                    className={selected ? 'selected-button' : ''}
                    aria-label={`${selected ? 'Remove' : 'Add'} ${i.name}`}
                    onClick={() => toggle(p.id)}
                  >
                    {selected ? <Check size={16} /> : <Plus size={16} />}{' '}
                    {selected ? 'Selected' : 'Add peer'}
                  </button>
                </div>
              );
            })}
          {suggestions.length === 0 && (
            <Empty>Enable at least one criterion with a positive weight to see suggestions.</Empty>
          )}
        </div>
      </Panel>
      <Panel title="Selected comparison">
        <PeerTable focus={focus} peers={peers} edition={edition} />
      </Panel>
    </>
  );
}
