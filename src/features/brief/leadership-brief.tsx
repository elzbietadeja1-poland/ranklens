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
export function Brief({ focus, peers, edition }: ContextProps & { peers: string[] }) {
  const { s, download, downloadPdf, notify } = useWorkspace(),
    b = RLI.brief(index, focus, peers, edition, s.targets[focus]);
  const [exporting, setExporting] = useState(false);
  async function exportPdf() {
    setExporting(true);
    try {
      const { createReport } = await import('@/lib/reports/create-report');
      if (
        await downloadPdf(
          `ranklens-${focus}-${edition}.pdf`,
          createReport(focus, peers, edition, s.targets[focus]),
        )
      )
        notify('Leadership PDF exported.');
    } catch {
      notify('Could not generate the PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  }
  const text = [
    b.headline,
    ...b.points,
    'Questions to investigate',
    ...b.questions,
    'Caveats',
    ...b.caveats,
  ].join('\n\n');
  return (
    <Panel
      title="A briefing you can stand behind"
      aside={
        <div className="actions">
          <button className="primary" disabled={exporting} onClick={exportPdf}>
            <Download size={16} />
            {exporting ? 'Preparing PDF…' : 'Export PDF'}
          </button>
          <button onClick={() => download('ranklens-leadership-brief.txt', text)}>
            <Download size={16} />
            Download brief
          </button>
        </div>
      }
    >
      <article className="brief-document">
        <Badge tone="positive">QS {edition} · Leadership brief</Badge>
        <h2>{index.institution(focus).name}</h2>
        {s.targets[focus]?.demonstration && <Badge>Includes an illustrative demo target</Badge>}
        <p className="brief-lead">{b.headline}</p>
        {b.points.map((p: string) => (
          <p key={p}>{p}</p>
        ))}
        <h3>Questions to investigate</h3>
        {b.questions.length ? (
          b.questions.map((q: string) => <p key={q}>{q}</p>)
        ) : (
          <p>Add a peer group or a strategic target for more context.</p>
        )}
        <h3>Read this with the right context</h3>
        {b.caveats.map((c: string) => (
          <p className="muted" key={c}>
            {c}
          </p>
        ))}
        <div className="document-footer">
          Generated from fixed analytical rules. The same data and selections produce the same
          briefing.
        </div>
      </article>
    </Panel>
  );
}
