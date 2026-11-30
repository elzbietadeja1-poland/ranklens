import { RL, index } from '@/lib/rankings';
import { Badge } from '@/components/ui/badge';
import { RankLabel } from '@/components/rankings/rank-label';
export function PeerTable({
  focus,
  peers,
  edition,
}: {
  focus: string;
  peers: string[];
  edition: number;
}) {
  const prev = index.editions.filter((e: number) => e < edition).at(-1);
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Institution</th>
            <th>QS {edition}</th>
            <th>Change</th>
            <th>Gap from focus</th>
          </tr>
        </thead>
        <tbody>
          {[focus, ...peers]
            .sort(
              (a, b) =>
                (RL.midpoint(index.rank(a, edition)) ?? Infinity) -
                (RL.midpoint(index.rank(b, edition)) ?? Infinity),
            )
            .map((id) => {
              const inst = index.institution(id),
                r = index.rank(id, edition),
                m = prev ? RL.movement(index.rank(id, prev), r) : null,
                g = RL.gap(index.rank(focus, edition), r);
              return (
                <tr key={id} className={id === focus ? 'focus-row' : ''}>
                  <td>
                    <strong>{inst.name}</strong>
                    <small>
                      {inst.country}
                      {id === focus ? ' · Selected institution' : ''}
                    </small>
                  </td>
                  <td className="number">
                    <RankLabel rank={r} institution={id} edition={edition} />
                  </td>
                  <td>
                    <Badge
                      tone={
                        m?.dir === 'up' ? 'positive' : m?.dir === 'down' ? 'negative' : 'neutral'
                      }
                    >
                      {m ? RL.describeMovement(m) : 'No prior edition'}
                    </Badge>
                  </td>
                  <td>
                    {id === focus
                      ? 'Reference'
                      : !g
                        ? 'Unavailable'
                        : g.order === 'level'
                          ? 'Tied'
                          : g.order === 'overlap'
                            ? 'Not separable'
                            : `${RL.fmtInterval(g)} ${g.order === 'ahead' ? 'behind' : 'ahead'}`}
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}
