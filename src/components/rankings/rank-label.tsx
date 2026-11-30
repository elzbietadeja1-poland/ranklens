'use client';
import { useRef } from 'react';
import { Info } from 'lucide-react';
import { index } from '@/lib/rankings';
import type { Rank } from '@/types/rankings';
export function RankLabel({
  rank,
  institution,
  edition,
}: {
  rank: Rank | null;
  institution?: string;
  edition?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const observation = institution && edition ? index.observation(institution, edition) : null;
  const label = (
    <span
      title={
        rank
          ? rank.exact
            ? rank.tie
              ? 'Published tied rank'
              : 'Exact published rank'
            : 'Published interval; exact position is unknown'
          : 'No published observation'
      }
    >
      {rank?.label ?? '—'}
    </span>
  );
  if (!observation) return label;
  return (
    <>
      <button
        className="rank-source"
        aria-label={`View source for ${index.institution(institution!).name}, QS ${edition}`}
        onClick={() => dialog.current?.showModal()}
      >
        {label}
        <Info size={13} />
      </button>
      <dialog className="source-dialog" ref={dialog} aria-label="Published ranking source">
        <h2>Published ranking source</h2>
        <p>{index.institution(institution!).name}</p>
        <dl>
          <div>
            <dt>Edition</dt>
            <dd>QS {edition}</dd>
          </div>
          <div>
            <dt>Published label</dt>
            <dd>{observation.label}</dd>
          </div>
          <div>
            <dt>Position bounds</dt>
            <dd>
              {observation.lo}–{observation.hi}
            </dd>
          </div>
          <div>
            <dt>Retrieved</dt>
            <dd>{observation.retrieved}</dd>
          </div>
        </dl>
        <p className="muted">
          {rank?.exact
            ? rank.tie
              ? 'Published tied position.'
              : 'Exact published position.'
            : 'Published band. The exact position is unknown.'}
        </p>
        <a href={observation.sourceUrl} target="_blank" rel="noreferrer">
          Open QS source profile
        </a>
        <p className="caption">
          The source page may now display a newer edition. This record preserves the captured
          edition and retrieval date.
        </p>
        <form method="dialog">
          <button>Close source</button>
        </form>
      </dialog>
    </>
  );
}
