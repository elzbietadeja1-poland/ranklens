import { RL, index } from '@/lib/rankings';
import type { Rank } from '@/types/rankings';
const colors = ['#137c66', '#497aba', '#a185b8', '#d39a43', '#748c8f', '#cd7777'];
export function Trajectory({ ids, edition }: { ids: string[]; edition: number }) {
  const editions = index.editions.filter((e: number) => e <= edition);
  const points = ids
    .flatMap((id) => editions.map((ed: number) => index.rank(id, ed)))
    .filter(Boolean);
  const max = Math.max(100, ...points.map((r: Rank) => r.hi));
  const ceiling = Math.ceil(max / 100) * 100;
  const x = (i: number) => 70 + i * (740 / Math.max(1, editions.length - 1)),
    y = (r: number) => 35 + ((r - 1) / ceiling) * 235;
  return (
    <>
      <div className="chart">
        <svg
          viewBox="0 0 850 320"
          role="img"
          aria-label="Ranking trajectories. Better ranks are higher. Shaded bars show published bands."
        >
          {[1, Math.round(ceiling / 3), Math.round((ceiling * 2) / 3), ceiling].map((t) => (
            <g key={t}>
              <line x1="70" x2="810" y1={y(t)} y2={y(t)} stroke="#e9edf0" />
              <text x="48" y={y(t) + 5} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
          {editions.map((ed: number, i: number) => (
            <text key={ed} x={x(i)} y="305" textAnchor="middle">
              {ed}
            </text>
          ))}
          {ids.map((id, j) => {
            const vals = editions.map((ed: number, i: number) => {
              const r = index.rank(id, ed);
              return r ? { r, x: x(i), y: y(RL.midpoint(r)) } : null;
            });
            return (
              <g key={id}>
                {vals.map(
                  (v: any, i: number) =>
                    v && (
                      <g key={i}>
                        {i > 0 && vals[i - 1] && (
                          <line
                            x1={vals[i - 1]!.x}
                            y1={vals[i - 1]!.y}
                            x2={v.x}
                            y2={v.y}
                            stroke={colors[j]}
                            strokeWidth={j ? 2 : 3}
                            opacity={j ? 0.7 : 1}
                          />
                        )}
                        <line
                          x1={v.x}
                          x2={v.x}
                          y1={y(v.r.lo)}
                          y2={y(v.r.hi)}
                          stroke={colors[j]}
                          strokeWidth="12"
                          opacity=".2"
                        />
                        <circle
                          cx={v.x}
                          cy={v.y}
                          r={j ? 4 : 5}
                          fill={colors[j]}
                          stroke="white"
                          strokeWidth="2"
                        >
                          <title>
                            {`${index.institution(id).name}: ${v.r.label} (${editions[i]})`}
                          </title>
                        </circle>
                      </g>
                    ),
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="legend">
        {ids.map((id, i) => (
          <span key={id}>
            <i style={{ background: colors[i] }} />
            {index.institution(id).short}
          </span>
        ))}
      </div>
      <p className="caption">
        Lower rank is better. Band midpoints position the chart marks only; calculations retain the
        full intervals.
      </p>
    </>
  );
}
