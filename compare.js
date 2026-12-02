/* Compare two date ranges side by side: key figures plus matching charts that share one scale. */
let D = prep(DEMO), bounds = {min: 0, max: 0}, GRP = 'Enrolment';
const F = {faculty: '', level: '', mode: '', programme: '', team: '', rep: '', channel: ''}, RNG = {A: {from: 0, to: 0}, B: {from: 0, to: 0}}, charts = {}, FILTERS = Object.keys(F);
const fE = r => (!F.faculty || r.faculty === F.faculty) && (!F.level || r.level === F.level) && (!F.mode || r.mode === F.mode) && (!F.programme || r.programme === F.programme);
const fS = r => (!F.team || r.team === F.team) && (!F.rep || r.rep === F.rep), fC = r => !F.channel || r.channel === F.channel;
const rows = (k, f, r) => D[k].filter(x => f(x) && inR(x, r.from, r.to));
const E = r => rows('enrol', fE, r), S = r => rows('sales', fS, r), CH = r => rows('channels', fC, r), ST = r => rows('stages', fS, r), DR = r => rows('drops', fS, r), LK = r => rows('likes', fS, r);
const isOn = x => x.mode === ONLINE, rangeLbl = r => r.from === r.to ? lbl(r.from) : `${lbl(r.from)} \u2013 ${lbl(r.to)}`;
const GROUPS = ['Enrolment', 'Sales', 'Channels', 'Pipeline', 'All'];

/* ---------- ranges ---------- */
function periodList(which) {
  const {min, max} = bounds, y = Math.floor(max / 12), q = y * 12 + Math.floor((max % 12) / 3) * 3;
  const P = [['m3', 'Last 3 months', [max - 2, max]], ['m6', 'Last 6 months', [max - 5, max]], ['m12', 'Last 12 months', [max - 11, max]], ['ytd', 'Year to date', [y * 12, max]], ['lq', 'Last quarter', [q - 3, q - 1]], ['ly', 'Last year', [(y - 1) * 12, y * 12 - 1]]];
  for (let yy = y; yy >= Math.floor(min / 12); yy--) P.push(['y' + yy, `Calendar year ${yy}`, [yy * 12, yy * 12 + 11]]);
  P.push(['all', 'All time', [min, max]]);
  if (which === 'B') P.unshift(['sply', 'Same period last year', [RNG.A.from - 12, RNG.A.to - 12]], ['prev', 'Previous period', [RNG.A.from - (RNG.A.to - RNG.A.from + 1), RNG.A.from - 1]]);
  return P;
}
function setRange(w, a, b, key = 'custom') {
  a = Math.max(bounds.min, Math.min(a, bounds.max)); b = Math.max(a, Math.min(b, bounds.max));
  Object.assign(RNG[w], {from: a, to: b, key}); $('#from' + w).value = a; $('#to' + w).value = b; $('#per' + w).value = key; if (key === 'custom') $('#rng' + w).dataset.custom = '1'; else delete $('#rng' + w).dataset.custom;
}
function setPeriod(w, key) { const p = periodList(w).find(x => x[0] === key); if (p) setRange(w, ...p[2], key); else setRange(w, RNG[w].from, RNG[w].to); if (w === 'A' && ['sply', 'prev'].includes(RNG.B.key)) setPeriod('B', RNG.B.key); }

/* ---------- filters ---------- */
const fill = (id, vals, name, order, keep) => { const cur = F[id], v = [...new Set(vals)].filter(Boolean).sort(order || undefined);
  $('#' + id).innerHTML = `<option value="">All ${name}</option>` + v.map(x => `<option>${escH(x)}</option>`).join(''); F[id] = keep && v.includes(cur) ? cur : ''; $('#' + id).value = F[id]; };
function refill(keep) {
  fill('programme', D.enrol.filter(r => (!F.faculty || r.faculty === F.faculty) && (!F.level || r.level === F.level) && (!F.mode || r.mode === F.mode)).map(r => r.programme), 'programmes', undefined, keep);
  fill('rep', D.sales.filter(r => !F.team || r.team === F.team).map(r => r.rep), 'reps', undefined, keep);
}
function init() {
  const all = [...D.enrol, ...D.sales, ...D.channels, ...D.repchan, ...D.stages].map(r => r.t), now = new Date().getFullYear() * 12 + new Date().getMonth();
  bounds = all.length ? {min: Math.min(...all), max: Math.max(...all)} : {min: now, max: now};
  const mo = []; for (let t = bounds.min; t <= bounds.max; t++) mo.push(`<option value="${t}">${lbl(t)}</option>`);
  for (const w of ['A', 'B']) { $('#from' + w).innerHTML = $('#to' + w).innerHTML = mo.join(''); }
  fill('faculty', D.enrol.map(r => r.faculty), 'faculties'); fill('level', D.enrol.map(r => r.level), 'levels', (x, y) => lvi(x) - lvi(y)); fill('mode', D.enrol.map(r => r.mode), 'study modes');
  fill('team', D.sales.map(r => r.team), 'teams'); fill('channel', D.channels.map(r => r.channel), 'channels'); refill(false);
  for (const w of ['A', 'B']) $('#per' + w).innerHTML = periodList(w).map(p => `<option value="${p[0]}">${p[1]}</option>`).join('') + '<option value="custom">Custom range</option>';
  setPeriod('A', 'ytd'); setPeriod('B', 'sply'); render();
}
for (const w of ['A', 'B']) {
  $('#per' + w).onchange = e => { setPeriod(w, e.target.value); render(); };
  $('#from' + w).onchange = e => { const v = +e.target.value; setRange(w, v, Math.max(v, RNG[w].to)); render(); };
  $('#to' + w).onchange = e => { const v = +e.target.value; setRange(w, Math.min(RNG[w].from, v), v); render(); };
}
$('#swap').onclick = () => { const a = {...RNG.A}, b = {...RNG.B}; setRange('A', b.from, b.to); setRange('B', a.from, a.to); render(); };
FILTERS.forEach(id => $('#' + id).onchange = e => { F[id] = e.target.value; refill(true); render(); });
$('#clear').onclick = () => { FILTERS.forEach(id => { F[id] = ''; $('#' + id).value = ''; }); refill(false); render(); };
$('#filterToggle').onclick = () => { const o = $('.filterbar').classList.toggle('open'); $('#filterToggle').setAttribute('aria-expanded', String(o)); };
$('#grp').addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (b) { GRP = b.dataset.g; render(); } });

/* ---------- key figures ---------- */
const KP = [['Students enrolled', n0, 'rel', 1], ['Enrolment vs target', pct, 'pts', 1], ['Offer to enrolment', pct, 'pts', 1], ['Online', pct, 'pts', 1], ['Revenue', rm, 'rel', 1], ['Sales vs target', pct, 'pts', 1],
  ['Cost per enrolment', v => ok(v) ? 'RM ' + n0(v) : '\u2014', 'rel', 0], ['Lead to enrolled', pct, 'pts', 1]];
function kpiVals(r) {
  const e = E(r), s = S(r), c = CH(r), t = ST(r), en = sum(e, 'enrolled');
  return [en, en / sum(e, 'target'), en / sum(e, 'offers'), sum(e.filter(isOn), 'enrolled') / en, sum(e, x => x.enrolled * x.fee), sum(s, 'enrolments') / sum(s, 'target'), sum(c, 'spend') / sum(c, 'enrolments'), sum(t, 's7') / sum(t, 's0')];
}
function drawKpis() {
  const a = kpiVals(RNG.A), b = kpiVals(RNG.B);
  $('#cmpTable').innerHTML = `<tr><th>Measure</th><th><span class="tg tgA">A</span><span class="rl">${rangeLbl(RNG.A)}</span></th><th><span class="tg tgB">B</span><span class="rl">${rangeLbl(RNG.B)}</span></th><th>A vs B</th></tr>` + KP.map(([n, f, kind, up], i) => {
    const d = kind === 'pts' ? (a[i] - b[i]) * 100 : (a[i] / b[i] - 1) * 100, has = ok(d) && isFinite(d);
    return `<tr><td>${n}</td><td>${f(a[i])}</td><td>${f(b[i])}</td><td class="${has ? ((d >= 0) === !!up ? 'up2' : 'dn2') : ''}">${has ? (d >= 0 ? '+' : '') + d.toFixed(1) + (kind === 'pts' ? ' pts' : '%') : '\u2014'}</td></tr>`;
  }).join('');
}

/* ---------- chart pairs ---------- */
const val = c => c.chart.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y;
const byCombined = (key, w) => (ra, rb) => { const m = {}; [...ra, ...rb].forEach(x => { m[x[key]] = (m[x[key]] || 0) + (typeof w === 'function' ? w(x) : x[w]); }); return Object.keys(m).sort((p, q) => m[q] - m[p]); };
const bar = (label, color, data, extra) => ({type: 'bar', label, backgroundColor: color, data, ...extra});
const SPECS = [
  {id: 'intake', grp: 'Enrolment', title: 'Enrolment by intake', note: 'Local and international students per intake, with the target line.', stacked: true, one: r => { const g = byT(E(r)); return {labels: g.map(x => lbl(x.t)), total: sum(E(r), 'enrolled'), fmt: n0,
    ds: [bar('Local', C.teal, g.map(x => sum(x.r, 'enrolled') - sum(x.r, 'intl')), {stack: 's', order: 1}), bar('International', C.mint, g.map(x => sum(x.r, 'intl')), {stack: 's', order: 1}),
      {type: 'line', order: 0, label: 'Target', borderColor: C.saffron, backgroundColor: C.saffron, pointBorderColor: C.surface, pointBorderWidth: 1.5, borderWidth: 2.5, pointRadius: 4, data: g.map(x => sum(x.r, 'target'))}],
    foot: i => `${pct(sum(g[i].r, 'enrolled') / sum(g[i].r, 'target'), 0)} of target`}; }},
  {id: 'level', grp: 'Enrolment', title: 'Enrolment by level and study mode', note: 'On-campus against online (ODL) students at each level.', horizontal: true, stacked: true,
    labels: (a, b) => [...new Set([...E(a), ...E(b)].map(x => x.level))].sort((p, q) => lvi(p) - lvi(q)), one: (r, ls) => { const e = E(r), g = ls.map(l => e.filter(x => x.level === l)); return {labels: ls, total: sum(e, 'enrolled'), fmt: n0,
    ds: [bar('On-campus', C.teal, g.map(z => sum(z.filter(x => !isOn(x)), 'enrolled'))), bar(ONLINE, C.saffron, g.map(z => sum(z.filter(isOn), 'enrolled')))], foot: i => `${n0(sum(g[i], 'enrolled'))} total`}; }},
  {id: 'faculty', grp: 'Enrolment', title: 'Enrolment by faculty', note: 'Enrolled against target for each faculty.', horizontal: true, labels: (a, b) => byCombined('faculty', 'enrolled')(E(a), E(b)), one: (r, ls) => { const e = E(r), g = ls.map(l => e.filter(x => x.faculty === l));
    return {labels: ls, total: sum(e, 'enrolled'), fmt: n0, ds: [bar('Enrolled', C.teal, g.map(z => sum(z, 'enrolled'))), bar('Target', C.saffron, g.map(z => sum(z, 'target')))], foot: i => `${pct(sum(g[i], 'enrolled') / sum(g[i], 'target'), 0)} of target`}; }},
  {id: 'monthly', grp: 'Sales', title: 'Monthly sales enrolments against target', note: 'All sales teams in the selection, month by month.', one: r => { const g = byT(S(r)); return {labels: g.map(x => lbl(x.t)), total: sum(S(r), 'enrolments'), fmt: n0,
    ds: [{type: 'line', label: 'Enrolments', borderColor: C.teal, backgroundColor: rgba(C.teal, .12), fill: true, borderWidth: 2, pointRadius: 3, tension: .3, data: g.map(x => sum(x.r, 'enrolments'))},
      {type: 'line', label: 'Target', borderColor: C.saffron, borderDash: [5, 4], borderWidth: 2, pointRadius: 0, tension: .3, data: g.map(x => sum(x.r, 'target'))}], foot: i => `${pct(sum(g[i].r, 'enrolments') / sum(g[i].r, 'target'), 0)} of target`}; }},
  {id: 'team', grp: 'Sales', title: 'Team results', note: 'Enrolments against target for each sales team.', labels: (a, b) => byCombined('team', 'enrolments')(S(a), S(b)), one: (r, ls) => { const s = S(r), g = ls.map(l => s.filter(x => x.team === l));
    return {labels: ls.map(l => SHORT[l] || l), total: sum(s, 'enrolments'), fmt: n0, ds: [bar('Enrolments', C.teal, g.map(z => sum(z, 'enrolments'))), bar('Target', C.saffron, g.map(z => sum(z, 'target')))], foot: i => `${ls[i]}: ${pct(sum(g[i], 'enrolments') / sum(g[i], 'target'), 0)} of target`}; }},
  {id: 'channel', grp: 'Channels', title: 'Enrolments by marketing channel', note: 'Hover a bar for cost per enrolment and return on ad spend.', horizontal: true, labels: (a, b) => byCombined('channel', 'enrolments')(CH(a), CH(b)), one: (r, ls) => { const c = CH(r), g = ls.map(l => c.filter(x => x.channel === l));
    return {labels: ls, total: sum(c, 'enrolments'), fmt: n0, ds: [bar('Enrolments', C.teal, g.map(z => sum(z, 'enrolments')))], foot: i => { const sp = sum(g[i], 'spend'); return `Cost per enrolment RM ${n0(sp / sum(g[i], 'enrolments'))} \u00b7 ROAS ${(sum(g[i], z => z.enrolments * z.value) / sp).toFixed(1)}x`; }}; }},
  {id: 'funnel', grp: 'Pipeline', title: 'Follow-up stages', note: 'Prospects at each stage from lead to enrolled (team and rep filters apply).', horizontal: true, one: r => { const t = STAGES.map((_, i) => sum(ST(r), 's' + i));
    return {labels: STAGES, total: t[0], fmt: v => n0(v) + ' leads', ds: [bar('Prospects', C.teal, t)], foot: i => `${pct(t[i] / t[0], 0)} of leads${i ? ' \u00b7 step ' + pct(t[i] / t[i - 1], 0) : ''}`}; }},
  {id: 'reasons', grp: 'Pipeline', title: 'Why prospects drop', note: 'Prospects lost by reason.', horizontal: true, labels: (a, b) => byCombined('reason', 'n')(DR(a), DR(b)), one: (r, ls) => { const d = DR(r), tot = sum(d, 'n');
    return {labels: ls, total: tot, fmt: v => n0(v) + ' lost', ds: [bar('Prospects lost', C.coral, ls.map(l => sum(d.filter(x => x.reason === l), 'n')))], foot: i => `${pct(sum(d.filter(x => x.reason === ls[i]), 'n') / tot, 0)} of lost prospects`}; }},
  {id: 'likes', grp: 'Pipeline', title: 'What prospects like about us', note: 'Share of mentions among enrolled students and prospects who dropped.', horizontal: true, pctAxis: true, labels: (a, b) => byCombined('factor', 'ne')(LK(a), LK(b)), one: (r, ls) => { const k = LK(r), te = sum(k, 'ne'), td = sum(k, 'nd'), g = ls.map(l => k.filter(x => x.factor === l));
    return {labels: ls, total: te, fmt: v => n0(v) + ' mentions', ds: [bar('Enrolled students', C.teal, g.map(z => te ? sum(z, 'ne') / te * 100 : 0)), bar('Prospects who dropped', C.saffron, g.map(z => td ? sum(z, 'nd') / td * 100 : 0))],
      foot: i => `${n0(sum(g[i], 'ne'))} enrolled \u00b7 ${n0(sum(g[i], 'nd'))} dropped mentions`}; }}];
function peak(d, stacked) { let m = 0; d.labels.forEach((_, i) => { let s = 0; d.ds.forEach(x => { const v = x.data[i] || 0; if (x.type === 'line' || !stacked) m = Math.max(m, v); else s += v; }); m = Math.max(m, s); }); return m; }
function chartOpts(s, d, max) {
  const v = {beginAtZero: true, suggestedMax: max, grid: {color: C.grid}, stacked: !!s.stacked, ticks: s.pctAxis ? {callback: x => x + '%'} : {}}, c = {grid: {display: false}, stacked: !!s.stacked};
  return {maintainAspectRatio: false, indexAxis: s.horizontal ? 'y' : 'x', plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, usePointStyle: true}},
    tooltip: {padding: 10, filter: x => val(x) !== 0, callbacks: {label: x => s.pctAxis ? `${x.dataset.label}: ${val(x).toFixed(1)}%` : `${x.dataset.label}: ${n0(val(x))}`, footer: d.foot ? it => d.foot(it[0].dataIndex) : undefined}}}, scales: s.horizontal ? {x: v, y: c} : {x: c, y: v}};
}
function drawPairs() {
  Object.values(charts).forEach(c => c.destroy()); Object.keys(charts).forEach(k => delete charts[k]);
  const list = SPECS.filter(s => GRP === 'All' || s.grp === GRP);
  $('#pairs').innerHTML = list.map(s => `<section class="pair"><div class="phd"><h2>${s.title}</h2><p class="note">${s.note}</p></div><div class="pcols">${['A', 'B'].map(w => `<div class="panel"><div class="pt"><span class="tg tg${w}">${w}</span><b>${rangeLbl(RNG[w])}</b><em id="tot_${s.id}${w}"></em></div><div class="chart${s.horizontal && s.id !== 'funnel' ? ' tall' : ''}"><canvas id="c_${s.id}${w}"></canvas></div></div>`).join('')}</div><p class="delta" id="dl_${s.id}"></p></section>`).join('');
  list.forEach(s => {
    const ra = RNG.A, rb = RNG.B, labels = s.labels ? s.labels(ra, rb) : null, a = s.one(ra, labels), b = s.one(rb, labels), max = Math.max(peak(a, s.stacked), peak(b, s.stacked)) * 1.05;
    [['A', a], ['B', b]].forEach(([w, d]) => {
      $('#tot_' + s.id + w).textContent = d.fmt(d.total);
      charts[s.id + w] = new Chart($('#c_' + s.id + w), {data: {labels: d.labels, datasets: d.ds}, options: chartOpts(s, d, max)});
    });
    const ch = a.total / b.total - 1; $('#dl_' + s.id).innerHTML = ok(ch) && isFinite(ch) ? `A against B: <b class="${ch >= 0 ? 'up2' : 'dn2'}">${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(1)}%</b> (${a.fmt(a.total)} against ${b.fmt(b.total)})` : '';
  });
}
function draw() {
  const n = FILTERS.filter(k => F[k]).length; $('#filterCount').textContent = n || '';
  $('#sub').textContent = `A: ${rangeLbl(RNG.A)}  against  B: ${rangeLbl(RNG.B)}`;
  $('#grp').innerHTML = GROUPS.map(g => `<button data-g="${g}" aria-pressed="${g === GRP}">${g}</button>`).join('');
  const side = ['faculty', 'level', 'mode', 'programme'].some(k => F[k]), sales = ['team', 'rep', 'channel'].some(k => F[k]);
  $('#fnote').textContent = [side && ['Sales', 'Channels', 'Pipeline'].includes(GRP) ? 'Sales, channel and pipeline data are not split by faculty, level, study mode or programme, so those filters do not apply to these charts.' : '', sales && GRP === 'Enrolment' ? 'Enrolment data is not split by team, rep or channel, so those filters do not apply to these charts.' : '',
    F.channel && GRP === 'Pipeline' ? 'Pipeline data is split by team and rep only.' : ''].filter(Boolean).join(' ');
  drawKpis(); drawPairs();
}
function render() { try { draw(); $('#status').textContent = ''; } catch (e) { console.error(e); $('#status').textContent = `Could not draw the comparison (${e.message}). Try clearing the filters.`; } }
async function boot() {
  setupSettings(render);
  const saved = await loadSaved(); if (saved && DKEYS.some(k => (saved[k] || []).length)) { D = prep(saved); $('#foot').textContent = 'Showing data from your uploaded files.'; }
  init();
}
