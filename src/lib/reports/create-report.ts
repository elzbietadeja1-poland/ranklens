import { jsPDF } from 'jspdf';
import font from './fonts/noto-sans';
import { RL, index, changes } from '@/lib/rankings';

export function createReport(
  focus: string,
  peers: string[],
  edition: number,
  target?: { rank: number; edition: number; demonstration?: boolean },
) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  pdf.addFileToVFS('NotoSans.ttf', font);
  pdf.addFont('NotoSans.ttf', 'NotoSans', 'normal');
  pdf.setFont('NotoSans');
  pdf.setProperties({
    title: `RankLens — ${index.institution(focus).name} — QS ${edition}`,
    author: 'RankLens',
    subject: 'University rankings leadership brief',
  });
  const ink = '#172e3e',
    muted = '#667782',
    green = '#137c66',
    line = '#e4e9ec',
    colors = ['#137c66', '#497aba', '#a185b8', '#d39a43', '#748c8f', '#cd7777'];
  function text(value: string, x: number, y: number, size = 9, color = ink) {
    pdf.setFontSize(size);
    pdf.setTextColor(color);
    pdf.text(value, x, y);
  }
  function paragraph(value: string, y: number, size = 8.2, width = 176) {
    pdf.setFontSize(size);
    pdf.setTextColor(ink);
    const rows = pdf.splitTextToSize(value, width);
    pdf.text(rows, 17, y, { lineHeightFactor: 1.35 });
    return rows.length * size * 0.3528 * 1.35;
  }
  pdf.setFillColor(20, 45, 60);
  pdf.rect(0, 0, 210, 24, 'F');
  text('RankLens', 17, 15, 16, '#ffffff');
  text('Leadership brief', 144, 15, 10, '#c7e0da');
  const inst = index.institution(focus),
    rank = index.rank(focus, edition),
    previous = index.editions.filter((e: number) => e < edition).at(-1),
    movement = previous ? RL.movement(index.rank(focus, previous), rank) : null,
    standing = RL.groupStanding(index, focus, peers, edition);
  text(`QS World University Rankings ${edition}`, 17, 34, 8, green);
  paragraph(inst.name, 43, 15, 176);
  const labels = [
    'World ranking',
    'Change since ' + (previous ?? 'prior edition'),
    'Peer group position',
  ];
  const values = [
    rank?.label ?? 'Unavailable',
    movement ? RL.describeMovement(movement) : 'No earlier edition',
    peers.length
      ? `${standing.bestPos === standing.worstPos ? standing.bestPos : standing.bestPos + '–' + standing.worstPos} of ${standing.size}`
      : 'No peers selected',
  ];
  [17, 78, 139].forEach((x, i) => {
    text(labels[i], x, 64, 7.5, muted);
    pdf.setFontSize(i === 1 ? 8 : 15);
    pdf.setTextColor(i === 0 ? green : ink);
    pdf.text(pdf.splitTextToSize(values[i], 53), x, 73, { lineHeightFactor: 1.3 });
  });
  text('Ranking trajectory', 17, 90, 10);
  const editions = index.editions.filter((e: number) => e <= edition),
    ids = [focus, ...peers];
  const max =
    Math.ceil(
      Math.max(
        100,
        ...ids.flatMap((id) => editions.map((ed: number) => index.rank(id, ed)?.hi ?? 0)),
      ) / 100,
    ) * 100;
  const x = (i: number) => 28 + (i * 160) / Math.max(1, editions.length - 1),
    y = (value: number) => 98 + ((value - 1) / max) * 35;
  [1, Math.round(max / 2), max].forEach((v) => {
    pdf.setDrawColor(line);
    pdf.setLineWidth(0.2);
    pdf.line(28, y(v), 188, y(v));
    text(String(v), 17, y(v) + 1, 6.5, muted);
  });
  editions.forEach((ed: number, i: number) => text(String(ed), x(i) - 4, 140, 7, muted));
  ids.forEach((id, j) => {
    let last: { x: number; y: number } | null = null;
    editions.forEach((ed: number, i: number) => {
      const r = index.rank(id, ed);
      if (!r) {
        last = null;
        return;
      }
      const px = x(i),
        py = y(RL.midpoint(r));
      pdf.setDrawColor(colors[j]);
      pdf.setFillColor(colors[j]);
      pdf.setLineWidth(j ? 0.45 : 0.8);
      if (last) pdf.line(last.x, last.y, px, py);
      if (!r.exact) {
        pdf.setLineWidth(1.5);
        pdf.line(px, y(r.lo), px, y(r.hi));
      }
      pdf.circle(px, py, 0.7, 'F');
      last = { x: px, y: py };
    });
  });
  ids.forEach((id, j) => {
    const col = j % 3,
      row = Math.floor(j / 3),
      px = 17 + col * 61;
    pdf.setFillColor(colors[j]);
    pdf.circle(px + 1, 147 + row * 5, 0.7, 'F');
    text(index.institution(id).short, px + 4, 148 + row * 5, 7, muted);
  });
  text('Competitive landscape', 17, 163, 10);
  pdf.setFillColor('#f2f6f7');
  pdf.rect(17, 167, 176, 8, 'F');
  text('Institution', 20, 172, 7, muted);
  text('QS ' + edition, 132, 172, 7, muted);
  text('Gap from focus', 154, 172, 7, muted);
  ids
    .sort(
      (a, b) =>
        (RL.midpoint(index.rank(a, edition)) ?? Infinity) -
        (RL.midpoint(index.rank(b, edition)) ?? Infinity),
    )
    .forEach((id, j) => {
      const yy = 180 + j * 7,
        inst = index.institution(id),
        r = index.rank(id, edition),
        gap = RL.gap(rank, r);
      if (id === focus) {
        pdf.setFillColor('#edf6f1');
        pdf.rect(17, yy - 4.5, 176, 7, 'F');
      }
      text(inst.name, 20, yy, 7.1);
      text(r?.label ?? '—', 132, yy, 8);
      const value =
        id === focus
          ? 'Reference'
          : !gap
            ? 'Unavailable'
            : gap.order === 'level'
              ? 'Tied'
              : gap.order === 'overlap'
                ? 'Not separable'
                : `${RL.fmtInterval(gap)} ${gap.order === 'ahead' ? 'behind' : 'ahead'}`;
      text(value, 154, yy, 7.1);
    });
  text('What to bring to the next decision', 17, 225, 10);
  let cursor = 232;
  const summary = changes(focus, peers, edition).points.slice(0, 2);
  if (target)
    summary.push(
      `Target: Top ${target.rank} by QS ${target.edition}${target.demonstration ? ' (illustrative demo target; not an institutional commitment)' : ''}.`,
    );
  summary.forEach((p) => {
    cursor += paragraph('• ' + p, cursor, 7.4) + 1;
  });
  const caveatY = Math.max(254, cursor + 2);
  paragraph(
    'Context: Curated 32-institution sample. Bands remain intervals; chart midpoints only position marks. Overall ranks do not establish causes of movement. Missing values are not estimated.',
    caveatY,
    7.1,
  );
  pdf.setDrawColor(line);
  pdf.line(17, 274, 193, 274);
  text('Published sources', 17, 280, 7, muted);
  ids.forEach((id, j) => {
    const observation = index.observation(id, edition);
    pdf.setFontSize(6.7);
    pdf.setTextColor(green);
    pdf.textWithLink(index.institution(id).short, 17 + j * 29, 285, {
      url: observation?.sourceUrl || index.institution(id).sourceUrl,
    });
  });
  text(
    `Focus record retrieved: ${index.observation(focus, edition)?.retrieved ?? 'Not stated'}`,
    104,
    280,
    6.5,
    muted,
  );
  return new Uint8Array(pdf.output('arraybuffer'));
}
