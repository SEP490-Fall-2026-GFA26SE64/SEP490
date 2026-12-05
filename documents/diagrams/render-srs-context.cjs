// node render-srs-context.cjs [chrome-executable]
// Reads mermaid/srs-context.mmd as the flow catalogue and draws a deterministic context diagram around the system circle.
// Left/right entities: inputs (entity -> system) leave the box top, outputs (system -> entity) enter the box bottom.
// Top/bottom entities: stepped connectors (box edge -> horizontal labelled segment -> circle); every label is horizontal.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.env.SRS_ROOT || path.resolve(__dirname, '..', '..');
const dir = process.env.SRS_OUT || path.join(root, 'documents', 'diagrams', 'mermaid');
const source = fs.readFileSync(path.join(root, 'documents', 'diagrams', 'mermaid', 'srs-context.mmd'), 'utf8');
const sides = { left: ['Guest', 'SystemAdmin', 'Manager'], right: ['Expert', 'Employee'], top: ['PlatformAdmin'], bottom: ['PayOS', 'Email'] };
const names = { Guest: 'Guest', SystemAdmin: 'System Administrator', Manager: 'L&D Manager', Email: 'Gmail SMTP', Expert: 'Expert', PlatformAdmin: 'Platform Administrator', Employee: 'Employee', PayOS: 'payOS' };
const entities = Object.values(sides).flat();
const edges = [...source.matchAll(/^\s+(\w+) -->\|"([^"]+)"\| (\w+)$/gm)].map(([, from, label, to]) => ({ from, label, to }));

// Catalogue checks
assert.equal(edges.length, 104);
assert.deepEqual([...entities].sort(), Object.keys(names).sort());
assert.equal(new Set(edges.map(e => [e.from, e.label, e.to].join('|'))).size, edges.length);
assert(!/occupation|ROI|training cost|monetary benefit/i.test(source), 'Excluded terminology or financial flows remain in context');
const verbLike = /\b(changes|updates|create|update|submit|approve|reject|view|manage|send|enter|select)\b$/i;
for (const e of edges) {
  assert((e.from === 'System') !== (e.to === 'System'), 'A context flow must cross the product boundary');
  assert(entities.includes(e.from === 'System' ? e.to : e.from), 'Unknown external entity');
  assert(!verbLike.test(e.label), `Flow label must be a noun phrase: ${e.label}`);
}
const flowsOf = id => ({ ins: edges.filter(e => e.from === id), outs: edges.filter(e => e.to === id) });

// Layout constants
const pitch = 28, entityGap = 40, boxGap = 18, boxW = 280, boxH = 76, margin = 40, labelW = 330, fanW = 210, radius = 470;
const vBand = 250, vPitch = 26, bottomGap = 40, sideSpan = 38 * Math.PI / 180;
const stairInner = 30, stairAttach = 20, stairOuter = 335, stairDrop = 14;
const attach = (k, n) => 16 + k * Math.min(24, (boxW - 32) / Math.max(n - 1, 1));

// Side columns (natural height first, then equal heights by stretching entity gaps)
const column = (ids, gap) => {
  let y = 0; const rows = [], boxes = [];
  for (const id of ids) {
    const { ins, outs } = flowsOf(id);
    ins.forEach((e, i) => { rows.push({ ...e, entity: id, dir: 'in', y: y + pitch / 2, k: ins.length - 1 - i, n: ins.length }); y += pitch; });
    if (ins.length) y += boxGap;
    const by = y; y += boxH;
    if (outs.length) y += boxGap;
    outs.forEach((e, i) => { rows.push({ ...e, entity: id, dir: 'out', y: y + pitch / 2, k: i, n: outs.length }); y += pitch; });
    rows.filter(r => r.entity === id).forEach(r => { r.boxY = by; });
    boxes.push({ id, y: by });
    y += gap;
  }
  return { rows, boxes, height: y - gap };
};
const natural = s => column(sides[s], entityGap).height;
const colH = Math.max(natural('left'), natural('right'));
const col = s => column(sides[s], entityGap + (colH - natural(s)) / Math.max(sides[s].length - 1, 1));
const L = col('left'), R = col('right');

const topY = margin;
const cy = Math.max(topY + boxH + vBand + radius, margin + colH / 2);
const colTop = cy - colH / 2;
const boxRightL = margin + boxW, fanStartL = boxRightL + labelW, cx = fanStartL + fanW + radius;
const width = 2 * cx, fanStartR = width - fanStartL, boxLeftR = width - boxRightL;
const bottomBoxY = cy + radius + vBand;
const height = Math.max(colTop + colH, bottomBoxY + boxH) + margin;

const boxes = {}, flows = [];
for (const [c, side, bx] of [[L, -1, margin], [R, 1, boxLeftR]]) {
  c.boxes.forEach(b => { boxes[b.id] = { x: bx, y: b.y + colTop }; });
  c.rows.forEach((r, i) => {
    const a = -sideSpan + 2 * sideSpan * (c.rows.length === 1 ? 0.5 : i / (c.rows.length - 1));
    const px = cx + side * radius * Math.cos(a), py = cy + radius * Math.sin(a), y = r.y + colTop, boxY = r.boxY + colTop;
    // the attachment point nearest the circle-facing edge serves the row nearest the box, so elbows nest without crossing
    const ax = side < 0 ? boxRightL - attach(r.k, r.n) : boxLeftR + attach(r.k, r.n);
    const fanX = side < 0 ? fanStartL : fanStartR, edgeX = side < 0 ? boxRightL : boxLeftR;
    flows.push({ ...r, labelText: r.label, side, anchor: [ax, r.dir === 'in' ? boxY : boxY + boxH], bends: [[ax, y], [fanX, y]], port: [px, py],
      label: { x: Math.min(edgeX, fanX), y: y - 22, w: labelW, h: 20, rotate: 0 } });
  });
}
// Top/bottom entities: vertical lines between the facing box edge and the circle
// Top/bottom entities: stepped connectors so every label sits on a horizontal segment.
// Each group of rows goes outward (dirX) from the box; the row nearest the box attaches farthest out and drops to the
// circle farthest out, so the steps nest without crossing.
const stair = (id, rowsTopToBottom, dirX, boxY, facing) => {
  const n = rowsTopToBottom.length;
  rowsTopToBottom.forEach((e, idx) => {
    const m = facing > 0 ? idx : n - 1 - idx; // m = 0 is the row nearest the box
    const ax = cx + dirX * (stairInner + stairAttach * (n - 1 - m));
    const ex = cx + dirX * (stairOuter - stairDrop * m);
    const ay = facing > 0 ? boxY + boxH : boxY;
    const y = facing > 0 ? ay + 24 + m * vPitch : ay - 24 - m * vPitch;
    const py = cy - facing * Math.sqrt(radius ** 2 - (ex - cx) ** 2);
    const lx = Math.min(ax, ex), lw = Math.abs(ax - ex);
    flows.push({ ...e, labelText: e.label, entity: id, side: 0, anchor: [ax, ay], bends: [[ax, y], [ex, y]], port: [ex, py],
      label: { x: lx, y: y - 22, w: lw, h: 20, rotate: 0 } });
  });
};
for (const id of sides.top) {
  boxes[id] = { x: cx - boxW / 2, y: topY };
  const { ins, outs } = flowsOf(id);
  stair(id, ins.map(e => ({ ...e, dir: 'in' })), -1, topY, 1);
  stair(id, outs.map(e => ({ ...e, dir: 'out' })), 1, topY, 1);
}
sides.bottom.forEach((id, i) => {
  const dirX = i === 0 ? -1 : 1;
  boxes[id] = { x: dirX < 0 ? cx - bottomGap / 2 - boxW : cx + bottomGap / 2, y: bottomBoxY };
  const { ins, outs } = flowsOf(id);
  stair(id, [...ins.map(e => ({ ...e, dir: 'in' })), ...outs.map(e => ({ ...e, dir: 'out' }))], dirX, bottomBoxY, -1);
});

// SVG
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, sans-serif">
<defs><marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#000"/></marker></defs>
<rect width="100%" height="100%" fill="#fff"/>
`;
for (const f of flows) {
  const d = 'M' + [f.anchor, ...f.bends, f.port].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
  // input: arrowhead at the system circle; output: arrowhead at the external entity
  svg += `<path d="${d}" fill="none" stroke="#000" stroke-width="1.1" ${f.dir === 'in' ? 'marker-end' : 'marker-start'}="url(#arrow)"/>\n`;
}
// labels written separately so text is never hidden under lines
for (const f of flows) {
  const t = esc(f.labelText);
  svg += f.label.rotate
    ? `<text transform="translate(${f.label.cx.toFixed(1)},${f.label.cy.toFixed(1)}) rotate(-90)" font-size="13" text-anchor="middle">${t}</text>\n`
    : `<text x="${f.label.x + f.label.w / 2}" y="${f.label.y + 17}" font-size="${f.side ? 14 : 13}" text-anchor="middle">${t}</text>\n`;
}
for (const [id, b] of Object.entries(boxes)) {
  svg += `<rect x="${b.x}" y="${b.y}" width="${boxW}" height="${boxH}" fill="#fff" stroke="#000" stroke-width="1.5"/>\n`;
  svg += `<text x="${b.x + boxW / 2}" y="${b.y + boxH / 2 + 8}" font-size="22" text-anchor="middle">${esc(names[id])}</text>\n`;
}
svg += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#fff" stroke="#000" stroke-width="3"/>\n`;
['Adapt-Learn-Graph', 'Knowledge Graph-Based Adaptive', 'Learning and Competency', 'Intelligence Platform'].forEach((t, i) =>
  svg += `<text x="${cx}" y="${cy - 60 + i * 44}" font-size="${i ? 30 : 38}" font-weight="bold" text-anchor="middle">${t}</text>\n`);
svg += `</svg>\n`;

// draw.io export: same geometry, editable vertices/edges
{
  const xa = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n4 = v => +v.toFixed(4), n1 = v => +v.toFixed(1), cells = [];
  for (const [id, b] of Object.entries(boxes))
    cells.push(`<mxCell id="entity-${id}" value="${xa(names[id])}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;fontSize=22;strokeWidth=1.5;" vertex="1" parent="1"><mxGeometry x="${n1(b.x)}" y="${n1(b.y)}" width="${boxW}" height="${boxH}" as="geometry"/></mxCell>`);
  cells.push(`<mxCell id="system" value="&lt;b&gt;&lt;font style=&quot;font-size:38px&quot;&gt;Adapt-Learn-Graph&lt;/font&gt;&lt;br&gt;Knowledge Graph-Based Adaptive&lt;br&gt;Learning and Competency&lt;br&gt;Intelligence Platform&lt;/b&gt;" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;fontSize=30;strokeWidth=3;" vertex="1" parent="1"><mxGeometry x="${n1(cx - radius)}" y="${n1(cy - radius)}" width="${radius * 2}" height="${radius * 2}" as="geometry"/></mxCell>`);
  flows.forEach((f, i) => {
    const b = boxes[f.entity];
    const bx = n4((f.anchor[0] - b.x) / boxW), by = n4((f.anchor[1] - b.y) / boxH);
    const ex = n4((f.port[0] - (cx - radius)) / (2 * radius)), ey = n4((f.port[1] - (cy - radius)) / (2 * radius));
    const pts = f.dir === 'in' ? f.bends : [...f.bends].reverse();
    const [src, tgt, ends] = f.dir === 'in'
      ? [`entity-${f.entity}`, 'system', `exitX=${bx};exitY=${by};exitDx=0;exitDy=0;entryX=${ex};entryY=${ey};entryDx=0;entryDy=0;`]
      : ['system', `entity-${f.entity}`, `exitX=${ex};exitY=${ey};exitDx=0;exitDy=0;entryX=${bx};entryY=${by};entryDx=0;entryDy=0;`];
    cells.push(`<mxCell id="flow-${i}" value="" style="edgeStyle=none;rounded=0;html=1;endArrow=block;endFill=1;strokeColor=#000000;strokeWidth=1.1;${ends}" edge="1" parent="1" source="${src}" target="${tgt}"><mxGeometry relative="1" as="geometry"><Array as="points">${pts.map(([x, y]) => `<mxPoint x="${n1(x)}" y="${n1(y)}"/>`).join('')}</Array></mxGeometry></mxCell>`);
    const l = f.label;
    cells.push(l.rotate
      ? `<mxCell id="label-${i}" value="${xa(f.labelText)}" style="text;html=1;align=center;verticalAlign=middle;fontSize=13;fontColor=#000000;rotation=-90;" vertex="1" parent="1"><mxGeometry x="${n1(l.cx - 6 - l.w / 2)}" y="${n1(l.cy - 10)}" width="${n1(l.w)}" height="20" as="geometry"/></mxCell>`
      : `<mxCell id="label-${i}" value="${xa(f.labelText)}" style="text;html=1;align=center;verticalAlign=bottom;fontSize=${f.side ? 14 : 13};fontColor=#000000;" vertex="1" parent="1"><mxGeometry x="${n1(l.x)}" y="${n1(l.y)}" width="${n1(l.w)}" height="20" as="geometry"/></mxCell>`);
  });
  fs.writeFileSync(path.join(dir, 'srs-context.drawio'), `<mxfile host="app.diagrams.net"><diagram id="srs-context" name="SRS-CONTEXT"><mxGraphModel dx="${Math.ceil(width)}" dy="${Math.ceil(height)}" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${Math.ceil(width)}" pageHeight="${Math.ceil(height)}" background="#ffffff" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>\n${cells.join('\n')}\n</root></mxGraphModel></diagram></mxfile>\n`);
}

// Geometry checks
for (const c of [L, R]) for (const b of c.boxes) {
  const rows = c.rows.filter(r => r.entity === b.id), firstOut = rows.findIndex(r => r.dir === 'out');
  assert(firstOut === -1 || rows.slice(firstOut).every(r => r.dir === 'out'), `${b.id}: inputs must precede outputs`);
}
for (const side of [-1, 1]) {
  const fs_ = flows.filter(f => f.side === side);
  for (let i = 1; i < fs_.length; i++) assert(fs_[i].bends[0][1] > fs_[i - 1].bends[0][1] && fs_[i].port[1] > fs_[i - 1].port[1], 'Side flow order must be monotonic');
}
for (const f of flows.filter(f => f.side === 0)) assert(f.label.w > f.labelText.length * 6.8, `Horizontal segment too short for label: ${f.labelText}`);
fs.writeFileSync(path.join(dir, 'srs-context.svg'), svg);
const count = ids => flows.filter(f => ids.includes(f.entity)).length;
const receipt = { width, height, externalEntities: 8, flows: flows.length, leftFlows: count(sides.left), rightFlows: count(sides.right), topFlows: count(sides.top), bottomFlows: count(sides.bottom),
  inputs: flows.filter(f => f.dir === 'in').length, outputs: flows.filter(f => f.dir === 'out').length };
assert.equal(receipt.flows, 104);
fs.writeFileSync(path.join(dir, 'srs-context-checks.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));

// Optional PNG export through a local Chrome
const chrome = process.argv[2] || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => fs.existsSync(p));
if (chrome) {
  const { chromium } = require(path.join(root, 'frontend', 'node_modules', '@playwright', 'test'));
  (async () => {
    const browser = await chromium.launch({ headless: true, executablePath: chrome });
    try {
      const page = await browser.newPage({ viewport: { width: Math.ceil(width), height: Math.ceil(height) } });
      await page.setContent(`<!doctype html><style>body{margin:0}</style>${svg}`);
      await page.locator('svg').screenshot({ path: path.join(dir, 'srs-context.png') });
    } finally { await browser.close(); }
  })().catch(error => { console.error(error); process.exitCode = 1; });
}
