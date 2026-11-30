import { changes } from '@/lib/rankings';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
export function Changes({
  focus,
  peers,
  edition,
}: {
  focus: string;
  peers: string[];
  edition: number;
}) {
  const summary = changes(focus, peers, edition);
  return (
    <Panel
      title="What changed?"
      aside={
        summary.previous ? (
          <Badge>
            QS {summary.previous} to {edition}
          </Badge>
        ) : undefined
      }
    >
      <ul className="change-summary">
        {summary.points.map((text: string) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <p className="caption">
        Describes observed ranking movement. Indicator scores are needed to explain its causes.
      </p>
    </Panel>
  );
}
