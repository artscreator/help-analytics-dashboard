/* Pipeline and follow-up analysis: stage funnel, why prospects drop, what they like about us, and a stage-by-rep breakdown. */
const STEP_HDR = ['Contact rate', 'Qualify rate', 'Counsel rate', 'Visit rate', 'Apply rate', 'Offer rate', 'Accept rate'];
const stageSums = rows => STAGES.map((_, i) => sum(rows, 's' + i));
const shade = (d, goodSide = true) => rgba(cssv(d >= 0 === goodSide ? '--good' : '--coral'), Math.min(.5, Math.abs(d) / .1 * .5));
const hm = (txt, bg, tip) => `<span class="hm" style="background:${bg}" title="${esc(tip)}">${txt}</span>`;
let PX = null, PTAB = 'stages';
const topOf = (rows, key, w) => { const m = Object.entries(group(rows, key)).map(([k, z]) => [k, sum(z, w)]).sort((p, q) => q[1] - p[1])[0], tot = sum(rows, w); return m && tot ? `${m[0]} (${pct(m[1] / tot, 0)})` : '—'; };
const NOTES = {
  stages: 'Each cell is the share of prospects who move on to the next stage. Colour shows the gap against all reps: green is better, red is worse. Hover a cell for the exact points.',
  drops: 'Share of each rep\'s lost prospects by reason. Red means this rep loses a bigger share to that reason than reps overall, green a smaller share.',
  likes: 'Share of each rep\'s enrolled students\' mentions by factor. Green means the factor is mentioned more often than for reps overall.'};

function renderPipeline(x) {
  PX = x; const {from, to} = x;
  const ST = D.stages.filter(r => fS(r) && inR(r, from, to)), STb = D.stages.filter(r => inR(r, from, to));
  const DRa = D.drops.filter(r => fS(r) && inR(r, from, to)), DR = PSTAGE < 0 ? DRa : DRa.filter(r => r.ti === PSTAGE), DRb = D.drops.filter(r => inR(r, from, to) && (PSTAGE < 0 || r.ti === PSTAGE));
  const LK = D.likes.filter(r => fS(r) && inR(r, from, to)), LKb = D.likes.filter(r => inR(r, from, to));
  const t = stageSums(ST), b = stageSums(STb), scoped = !!(F.team || F.rep), stageName = PSTAGE < 0 ? 'all stages' : TRANS[PSTAGE];
  $('#pipeNote').textContent = (F.channel || F.programme || F.faculty || F.level || F.mode) ? 'Pipeline data is split by sales team and rep only, so channel, programme, faculty, level and study-mode filters do not apply to this section.' : '';

  /* ---- stage funnel ---- */
  $('#pipeFunnel').innerHTML = !ST.length ? '<p class="empty">No pipeline data for this selection. Upload the Pipeline_Stages sheet to see follow-up stages.</p>' :
    '<div class="stgh"><span>Stage</span><span></span><span>Prospects</span><span>% of leads</span><span>Step</span><span>vs all reps</span></div>' + STAGES.map((s, i) => {
      const step = i ? t[i] / t[i - 1] : NaN, d = scoped && i ? step - b[i] / b[i - 1] : NaN;
      return `<button class="stg${i && PSTAGE === i - 1 ? ' on' : ''}" data-i="${i - 1}"${i ? '' : ' disabled'}><span>${s}</span><span class="b"><i style="width:${Math.max(2, t[i] / (t[0] || 1) * 100)}%"></i></span><em>${n0(t[i])}</em><em>${pct(t[i] / t[0], 0)}</em><em>${i ? pct(step, 0) : ''}</em><em class="${d >= 0 ? 'up2' : 'dn2'}">${ok(d) ? (d >= 0 ? '+' : '') + (d * 100).toFixed(1) + ' pts' : ''}</em></button>`;
    }).join('');

  /* ---- why prospects drop ---- */
  $('#reasonTitle').textContent = PSTAGE < 0 ? 'Why prospects drop (all stages)' : `Why prospects drop: ${stageName}`;
  $('#pipeChips').innerHTML = [['All stages', -1], ...TRANS.map((s, i) => [s, i])].map(([s, i]) => `<button data-i="${i}" aria-pressed="${PSTAGE === i}">${s}</button>`).join('');
  const byR = Object.entries(group(DR, 'reason')).map(([r, rows]) => ({r, n: sum(rows, 'n'), rows})).sort((p, q) => q.n - p.n), totD = sum(byR, 'n');
  mk('chReasons', {type: 'bar', data: {labels: byR.map(y => y.r), datasets: [{label: 'Prospects lost', data: byR.map(y => y.n), backgroundColor: C.coral}]},
    options: bo(i => { const y = byR[i], st = Object.entries(group(y.rows, 'ti')).map(([k, z]) => [+k, sum(z, 'n')]).sort((p, q) => q[1] - p[1])[0]; return `${pct(y.n / totD, 0)} of lost prospects${PSTAGE < 0 && st ? ` · mostly ${TRANS[st[0]]}` : ''}`; },
      {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {padding: 10, callbacks: {label: c => `${n0(val(c))} prospects`, footer: it => { const y = byR[it[0].dataIndex], st = Object.entries(group(y.rows, 'ti')).map(([k, z]) => [+k, sum(z, 'n')]).sort((p, q) => q[1] - p[1])[0]; return `${pct(y.n / totD, 0)} of lost prospects${PSTAGE < 0 && st ? ` · mostly ${TRANS[st[0]]}` : ''}`; }}}}, scales: {x: {grid: {color: C.grid}, beginAtZero: true}, y: {grid: {display: false}}}})});

  /* ---- where and why, stage by stage ---- */
  const topR = Object.entries(group(DRa, 'reason')).map(([r, rows]) => [r, sum(rows, 'n')]).sort((p, q) => q[1] - p[1]).slice(0, 6).map(y => y[0]);
  const sets = [...topR, 'Other'].map((r, k) => ({label: r, backgroundColor: PAL[k % PAL.length], data: TRANS.map((_, i) => { const rows = DRa.filter(z => z.ti === i); return r === 'Other' ? sum(rows.filter(z => !topR.includes(z.reason)), 'n') : sum(rows.filter(z => z.reason === r), 'n'); })}));
  mk('chStageReasons', {type: 'bar', data: {labels: TRANS.map(s => s.split(' \u2192 ').map((p, k) => k ? '\u2192 ' + p : p)), datasets: sets},
    options: bo(i => `${n0(t[i] - t[i + 1])} lost · ${pct(t[i + 1] / t[i], 0)} move on`, {scales: {x: {stacked: true, grid: {display: false}}, y: {stacked: true, grid: {color: C.grid}, beginAtZero: true}}})});

  /* ---- what prospects like ---- */
  const fa = Object.entries(group(LK, 'factor')).map(([f, rows]) => ({f, ne: sum(rows, 'ne'), nd: sum(rows, 'nd')})), TE = sum(fa, 'ne'), TD = sum(fa, 'nd'); fa.sort((p, q) => q.ne - p.ne);
  const likeCfg = {type: 'bar', data: {labels: fa.map(y => y.f), datasets: [{label: 'Enrolled students', backgroundColor: C.teal, data: fa.map(y => TE ? y.ne / TE * 100 : 0)}, {label: 'Prospects who dropped', backgroundColor: C.saffron, data: fa.map(y => TD ? y.nd / TD * 100 : 0)}]},
    options: bo(null, {indexAxis: 'y', scales: {x: {grid: {color: C.grid}, beginAtZero: true, ticks: {callback: v => v + '%'}}, y: {grid: {display: false}}}})};
  likeCfg.options.plugins.tooltip.callbacks = {label: c => `${c.dataset.label}: ${val(c).toFixed(1)}% of mentions (${n0(c.datasetIndex ? fa[c.dataIndex].nd : fa[c.dataIndex].ne)})`};
  mk('chLikes', likeCfg);

  /* ---- stage, reason and liked-factor tables by rep ---- */
  const reps = [...new Set(ST.map(r => r.rep))].sort(), bStep = b.slice(0, 7).map((v, i) => b[i + 1] / v);
  const stRows = reps.map(rep => { const rs = ST.filter(r => r.rep === rep), s = stageSums(rs), o = {_d: {team: rs[0].team, rep}, n: rep, team: rs[0].team, ld: s[0], ov: s[7] / s[0]}; let leak = 0, lk = 0;
    for (let i = 0; i < 7; i++) { const c = s[i + 1] / s[i], d = c - bStep[i]; o['c' + (i + 1)] = c; o['d' + (i + 1)] = d; if (d < leak) { leak = d; lk = i; } }
    o.leakN = leak; o.leak = leak < -.02 ? `${STEP_HDR[lk]} ${(leak * 100).toFixed(1)} pts` : '\u2014'; o.dr = topOf(DRa.filter(r => r.rep === rep), 'reason', 'n'); o.lkd = topOf(LK.filter(r => r.rep === rep), 'factor', 'ne'); return o; });
  tbl('#tPipeRep', [{h: 'Rep', k: 'n', f: r => `${r.n}<small>${r.team}</small>`}, {h: 'Leads', k: 'ld', f: r => n0(r.ld)},
    ...STEP_HDR.map((h, i) => ({h, k: 'c' + (i + 1), f: r => hm(pct(r['c' + (i + 1)], 0), shade(r['d' + (i + 1)]), `${TRANS[i]}: ${r['d' + (i + 1)] >= 0 ? '+' : ''}${(r['d' + (i + 1)] * 100).toFixed(1)} pts vs all reps`)})),
    {h: 'Lead to enrolled', k: 'ov', f: r => pct(r.ov)}, {h: 'Biggest gap vs all reps', k: 'leakN', f: r => r.leak}, {h: 'Main drop reason', k: 'dr'}, {h: 'Liked most by enrolled', k: 'lkd'}], stRows, 'ov');
  const mix = (rows, key, w, baseRows) => { const tot = sum(rows, w), bt = sum(baseRows, w), g = group(baseRows, key); return k => { const n = sum(rows.filter(r => r[key] === k), w), sh = tot ? n / tot : 0, bs = bt ? sum(g[k] || [], w) / bt : 0; return {n, sh, ix: bs ? sh / bs : 1}; }; };
  const dReasons = Object.entries(group(DR, 'reason')).map(([r, z]) => [r, sum(z, 'n')]).sort((p, q) => q[1] - p[1]).map(y => y[0]);
  const dRows = reps.map(rep => { const rs = DR.filter(r => r.rep === rep), f = mix(rs, 'reason', 'n', DRb), o = {_d: {team: (ST.find(r => r.rep === rep) || {}).team, rep}, n: rep, team: (ST.find(r => r.rep === rep) || {}).team, tr: sum(rs, 'n')}; dReasons.forEach((r, j) => Object.assign(o, {['r' + j]: f(r).sh, ['n' + j]: f(r).n, ['x' + j]: f(r).ix})); return o; });
  tbl('#tPipeDrop', [{h: 'Rep', k: 'n', f: r => `${r.n}<small>${r.team || ''}</small>`}, {h: 'Prospects lost', k: 'tr', f: r => n0(r.tr)},
    ...dReasons.map((rs, j) => ({h: rs, k: 'r' + j, f: r => hm(pct(r['r' + j], 0), shade(r['x' + j] - 1, false), `${n0(r['n' + j])} prospects, ${r['x' + j].toFixed(1)}x the all-rep share`)}))], dRows, 'tr');
  const lReasons = fa.map(y => y.f);
  const lRows = reps.map(rep => { const rs = LK.filter(r => r.rep === rep), f = mix(rs, 'factor', 'ne', LKb), o = {_d: {team: (ST.find(r => r.rep === rep) || {}).team, rep}, n: rep, team: (ST.find(r => r.rep === rep) || {}).team, tm: sum(rs, 'ne')}; lReasons.forEach((r, j) => Object.assign(o, {['r' + j]: f(r).sh, ['n' + j]: f(r).n, ['x' + j]: f(r).ix})); return o; });
  tbl('#tPipeLike', [{h: 'Rep', k: 'n', f: r => `${r.n}<small>${r.team || ''}</small>`}, {h: 'Mentions', k: 'tm', f: r => n0(r.tm)},
    ...lReasons.map((rs, j) => ({h: rs, k: 'r' + j, f: r => hm(pct(r['r' + j], 0), r['x' + j] > 1 ? shade(r['x' + j] - 1) : 'transparent', `${n0(r['n' + j])} mentions, ${r['x' + j].toFixed(1)}x the all-rep share`)}))], lRows, 'tm');
  $('#pipeTblNote').textContent = NOTES[PTAB] + (PTAB === 'drops' ? ` Stage: ${stageName}.` : '');
}

/* ---- interactions ---- */
const pipeStage = i => { PSTAGE = PSTAGE === i ? -1 : i; if (PX) renderPipeline(PX); };
$('#pipeFunnel').addEventListener('click', e => { const b = e.target.closest('button.stg'); if (b && +b.dataset.i >= 0) pipeStage(+b.dataset.i); });
$('#pipeChips').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { PSTAGE = +b.dataset.i; if (PX) renderPipeline(PX); } });
$('#pipeTabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-t]'); if (!b) return; PTAB = b.dataset.t;
  document.querySelectorAll('#pipeTabs button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  ['stages', 'drops', 'likes'].forEach(k => { $('#pw_' + k).hidden = k !== PTAB; }); $('#pipeTblNote').textContent = NOTES[PTAB] + (PTAB === 'drops' ? ` Stage: ${PSTAGE < 0 ? 'all stages' : TRANS[PSTAGE]}.` : '');
});
