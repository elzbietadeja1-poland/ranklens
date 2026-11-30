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
export function Targets({ focus, edition }: ContextProps) {
  const { s, change } = useWorkspace(),
    target = s.targets[focus],
    editable = W.canRunRound(s, focus),
    rd = W.activeRound(s, focus);
  const [rank, setRank] = useState('200'),
    [year, setYear] = useState('2030'),
    [note, setNote] = useState('');
  const stat = target
    ? RL.targetStatus(
        index.rank(focus, edition),
        target.rank,
        edition,
        target.edition,
        RL.historicPace(index, focus, edition),
      )
    : null;
  return (
    <>
      <Panel title="Make ambition measurable">
        <div className="panel-body">
          {target ? (
            <>
              <Badge tone={stat?.state === 'met' ? 'positive' : 'neutral'}>
                {stat?.state === 'met'
                  ? 'Target achieved'
                  : stat?.state === 'overlap'
                    ? 'Within published band'
                    : 'Target in progress'}
              </Badge>
              <h2 className="target-title">
                Top {target.rank} by QS {target.edition}
              </h2>
              {target.demonstration && (
                <Badge>Illustrative demo target · not an institutional commitment</Badge>
              )}
              <p>
                {stat?.state === 'open'
                  ? `${RL.fmtInterval({ ...stat.remaining, exact: stat.remaining.lo === stat.remaining.hi })} places to improve${stat.paceNeeded ? `, approximately ${Math.ceil(stat.paceNeeded.hi)} places per edition.` : '.'}`
                  : 'Target evaluated against the whole published interval.'}
              </p>
              <p className="muted">{target.note}</p>
            </>
          ) : (
            <Empty>
              No strategic target yet. A representative can set a target for their own institution.
            </Empty>
          )}
          {editable && (
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                change((d) => W.setTarget(d, focus, +rank, +year, note), 'Strategic target saved.');
              }}
            >
              <label>
                Target rank
                <input
                  required
                  type="number"
                  min="1"
                  max="1500"
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                />
              </label>
              <label>
                Target edition
                <input
                  required
                  type="number"
                  min={edition + 1}
                  max="2040"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </label>
              <label className="grow">
                Decision note
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Why this target?"
                />
              </label>
              <button className="primary">Save target</button>
            </form>
          )}
        </div>
      </Panel>
      <Panel title="Independent target calibration">
        <div className="panel-body">
          <p>
            Gather independent estimates before discussing a shared target. Values stay hidden from
            other participants until the representative reveals the round.
          </p>
          {!rd ? (
            editable ? (
              <button
                onClick={() =>
                  change((d) => {
                    W.openRound(d, focus, +year, 3);
                  }, 'Round opened. Collect at least 3 estimates.')
                }
              >
                Start round for QS {year}
              </button>
            ) : (
              <Empty>No calibration round is running.</Empty>
            )
          ) : (
            <>
              <Badge>
                {rd.status} · {rd.estimates.length} / {rd.min} minimum responses
              </Badge>
              {rd.status === 'open' && W.canEstimate(s, rd) && (
                <form
                  className="inline-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    change(
                      (d) => W.submitEstimate(d, rd.id, +rank, note),
                      'Your estimate was saved.',
                    );
                  }}
                >
                  <label>
                    Your estimated rank
                    <input
                      type="number"
                      required
                      min="1"
                      max="1500"
                      value={rank}
                      onChange={(e) => setRank(e.target.value)}
                    />
                  </label>
                  <label className="grow">
                    Your rationale
                    <input required value={note} onChange={(e) => setNote(e.target.value)} />
                  </label>
                  <button>Save my estimate</button>
                </form>
              )}
              {W.visibleEstimates(s, rd).map((v: any) => (
                <p key={v.by}>
                  {v.name}: <strong>{v.rank}</strong> — {v.rationale}
                </p>
              ))}
              {rd.status === 'open' && editable && (
                <button
                  disabled={rd.estimates.length < rd.min}
                  onClick={() => change((d) => W.revealRound(d, rd.id), 'Round revealed.')}
                >
                  Reveal estimates
                </button>
              )}
              {rd.status === 'revealed' && (
                <>
                  <p>
                    Median: <b>{W.roundStats(rd)?.median}</b> · Agreement:{' '}
                    {W.roundStats(rd)?.agreement}
                  </p>
                  {editable && (
                    <button
                      className="primary"
                      onClick={() =>
                        change(
                          (d) =>
                            W.decideRound(d, rd.id, Math.round(W.roundStats(rd)!.median), note),
                          'Median adopted as the strategic target.',
                        )
                      }
                    >
                      Adopt median as target
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </Panel>
    </>
  );
}
