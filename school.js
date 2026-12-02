/* HELP International School analytics: enrolment and capacity, admissions, bilingual programme, learning areas, retention and recommendations. */
const SD = window.SCHOOL, DM = SD.dims, STG = DM.stages, INT = DM.tracks[0], BIL = DM.tracks[1];
const mt = i => { const [y, m] = DM.months[i].split('-'); return +y * 12 + +m - 1; };
const X = {
  enrol: SD.enrol.map(a => ({t: mt(a[0]), ygi: a[1], stage: DM.yg[a[1]][0], yg: DM.yg[a[1]][1], track: DM.tracks[a[2]], enrolled: a[3], cap: a[4], join: a[5], leave: a[6], grad: a[7]})),
  adm: SD.adm.map(a => ({t: mt(a[0]), stage: STG[a[1]], track: DM.tracks[a[2]], f: a.slice(3)})),
  drops: SD.drops.map(a => ({t: mt(a[0]), stage: STG[a[1]], track: DM.tracks[a[2]], ti: a[3], reason: DM.reasons[a[4]], n: a[5]})),
  likes: SD.likes.map(a => ({t: mt(a[0]), stage: STG[a[1]], track: DM.tracks[a[2]], factor: DM.factors[a[3]], ne: a[4], nd: a[5]})),
  chn: SD.chn.map(a => ({t: mt(a[0]), stage: STG[a[1]], level: DM.levels[a[2]], assessed: a[3], offered: a[4], enrolled: a[5], suppl: a[6]})),
  learn: SD.learn.map(a => ({t: mt(a[0]), stage: STG[a[1]], track: DM.tracks[a[2]], area: DM.areas[a[3]][1], assessed: a[4], meeting: a[5]})),
  leave: SD.leave.map(a => ({t: mt(a[0]), stage: STG[a[1]], track: DM.tracks[a[2]], reason: DM.leaveReasons[a[3]], n: a[4]}))};
const F = {stage: '', yg: '', track: ''}, RG = {from: 0, to: 0}, FILTERS = Object.keys(F), charts = {}, TB = {};
let bounds = {min: 0, max: 0}, PST = -1, LT = 'Primary', LAREA = '', PTAB = 'All';
const fEn = r => (!F.stage || r.stage === F.stage) && (!F.yg || r.yg === F.yg) && (!F.track || r.track === F.track), fSt = r => (!F.stage || r.stage === F.stage) && (!F.track || r.track === F.track);
const inRG = (rows, f) => rows.filter(r => f(r) && r.t >= RG.from && r.t <= RG.to), pctOr = (a, b) => b ? a / b : NaN;
const STEPS = ['Enquiries', 'Tours', 'Applications', 'Assessments', 'Offers', 'Enrolled'];
const AREA_NOTE = {'Science': 'Primary: Years 5 and 6 only', 'STEM': 'Computer science and design technology, Years 5 and 6', 'Islamic Studies': 'Muslim students only', 'Bahasa Malaysia': 'Compulsory for Malaysian students', 'Mandarin': 'All students', 'International Primary Curriculum': 'Enquiry-based themes: history, geography, arts, international mindedness',
  'Singapore Mathematics': 'Singapore Mathematics Curriculum', 'Project Purpose': 'Sixth Form option', 'Independent Research': 'Sixth Form option', 'Entrepreneurial and Enrichment': 'Business and career skill development', 'PSHE, Careers and Digital Citizenship': 'Personal, social and health education with career development', 'Communication and language': 'English, Mandarin, Bahasa Malaysia', 'Knowledge and understanding of the world': 'International mindedness'};

/* ---------- table, chart and drill helpers ---------- */
const val = c => c.chart.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y;
const mkc = (id, cfg) => { charts[id]?.destroy(); charts[id] = new Chart($('#' + id), cfg); };
const bo = (footer, o = {}) => ({maintainAspectRatio: false, plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, usePointStyle: true}}, tooltip: {padding: 10, filter: c => val(c) !== 0, callbacks: {label: c => `${c.dataset.label}: ${n0(val(c))}`, footer: footer ? it => footer(it[0].dataIndex) : undefined}}},
  scales: {x: {grid: {display: false}}, y: {grid: {color: C.grid}, beginAtZero: true}}, ...o});
const hbar = {indexAxis: 'y', scales: {x: {grid: {color: ''}, beginAtZero: true}, y: {grid: {display: false}}}};
const hscales = (stacked, extra = {}) => ({x: {stacked, grid: {color: C.grid}, beginAtZero: true, ...extra}, y: {stacked, grid: {display: false}}});
const barPct = v => !ok(v) ? '\u2014' : `<span>${pct(v, 0)}</span><span class="bar"><i class="fill-${v > .97 ? 'low' : v >= .65 ? 'ok' : 'mid'}" style="width:${Math.min(v, 1.1) / 1.1 * 100}%"></i></span>`;
function tbl(id, cols, rows, def, dir = -1) { const s = TB[id] ??= {k: def, d: dir}; Object.assign(s, {cols, rows}); drawT(id); }
function drawT(id) {
  const {cols, rows, k, d} = TB[id], sorted = [...rows].sort((x, y) => (typeof x[k] === 'string' ? x[k].localeCompare(y[k]) : (x[k] || 0) - (y[k] || 0)) * d);
  $(id).innerHTML = `<tr>${cols.map(c => `<th data-k="${c.k}" tabindex="0" aria-sort="${c.k === k ? (d < 0 ? 'descending' : 'ascending') : 'none'}">${c.h}${c.k === k ? (d < 0 ? ' \u25BC' : ' \u25B2') : ''}</th>`).join('')}</tr>` +
    (sorted.length ? sorted.map(r => `<tr${r._d ? ` data-d="${encodeURIComponent(JSON.stringify(r._d))}" title="Click to focus"` : ''}>${cols.map(c => `<td>${c.f ? c.f(r) : r[c.k]}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="empty">No rows for this selection. Widen the date range or clear the filters.</td></tr>`);
}
for (const id of ['#tYG', '#tCh', '#tArea']) {
  const h = e => { const tr = e.target.closest('tr[data-d]'); if (tr && e.type === 'click') return focus(JSON.parse(decodeURIComponent(tr.dataset.d))); const th = e.target.closest('th[data-k]'); if (!th || (e.type === 'keydown' && e.key !== 'Enter')) return; const s = TB[id]; s.d = s.k === th.dataset.k ? -s.d : -1; s.k = th.dataset.k; drawT(id); };
  $(id).addEventListener('click', h); $(id).addEventListener('keydown', h);
}
function focus(d, to) {
  const {pst, lt, area, ...f} = d; if (pst !== undefined) PST = pst; if (lt) LT = lt; if (area !== undefined) LAREA = area; Object.assign(F, f); fillYG(true); FILTERS.forEach(k => { $('#f_' + k).value = F[k]; }); render();
  const el = to && $(to); if (el) el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
}
function spark(vals, hi) {
  if (vals.length < 2) return ''; const w = 140, h = 28, mn = Math.min(...vals), mx = Math.max(...vals), p = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 6)]);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" style="stroke:var(--spark)" stroke-width="1.5" points="${p.map(x => x.join(',')).join(' ')}"/><circle cx="${p[hi][0]}" cy="${p[hi][1]}" r="3" style="fill:var(--saffron)"/></svg>`;
}
function delta(cur, prev, kind, has, goodUp = true) {
  if (!has || !ok(cur) || !ok(prev) || prev === 0) return '<span>No data for last year</span>';
  const d = kind === 'pts' ? (cur - prev) * 100 : (cur / prev - 1) * 100;
  return `<span class="${(d >= 0) === goodUp ? 'up' : 'down'}">${d >= 0 ? '\u25B2' : '\u25BC'} ${Math.abs(d).toFixed(1)}${kind === 'pts' ? ' pts' : '%'}</span> vs last year`;
}

/* ---------- date range and filters ---------- */
function periods() {
  const {min, max} = bounds, y = Math.floor(max / 12), ay = t => (t % 12 >= 8 ? Math.floor(t / 12) : Math.floor(t / 12) - 1) * 12 + 8, cur = ay(max);
  const P = [['m3', 'Last 3 months', [max - 2, max]], ['m6', 'Last 6 months', [max - 5, max]], ['m12', 'Last 12 months', [max - 11, max]], ['ay', 'This academic year', [cur, max]], ['lay', 'Last academic year', [cur - 12, cur - 1]], ['ytd', 'Year to date', [y * 12, max]]];
  for (let yy = y; yy >= Math.floor(min / 12); yy--) P.push(['y' + yy, `Calendar year ${yy}`, [yy * 12, yy * 12 + 11]]); P.push(['all', 'All time', [min, max]]); return P;
}
function setRange(a, b, key = 'custom') { a = Math.max(bounds.min, Math.min(a, bounds.max)); b = Math.max(a, Math.min(b, bounds.max)); RG.from = a; RG.to = b; $('#from').value = a; $('#to').value = b; $('#period').value = key; }
function setPeriod(key) { const p = periods().find(x => x[0] === key); p ? setRange(...p[2], key) : setRange(RG.from, RG.to); }
const fill = (id, vals, name, keep) => { const cur = F[id], v = [...new Set(vals)]; $('#f_' + id).innerHTML = `<option value="">All ${name}</option>` + v.map(x => `<option>${escH(x)}</option>`).join(''); F[id] = keep && v.includes(cur) ? cur : ''; $('#f_' + id).value = F[id]; };
const fillYG = keep => fill('yg', DM.yg.filter(y => !F.stage || y[0] === F.stage).map(y => y[1]), 'year groups', keep);
function init() {
  const ts = X.enrol.map(r => r.t); bounds = {min: Math.min(...ts), max: Math.max(...ts)};
  const mo = []; for (let t = bounds.min; t <= bounds.max; t++) mo.push(`<option value="${t}">${lbl(t)}</option>`); $('#from').innerHTML = $('#to').innerHTML = mo.join('');
  $('#period').innerHTML = periods().map(p => `<option value="${p[0]}">${p[1]}</option>`).join('') + '<option value="custom">Custom range</option>';
  fill('stage', STG, 'stages'); fill('track', DM.tracks, 'tracks'); fillYG(false); setPeriod('m12'); render();
}
$('#period').onchange = e => { setPeriod(e.target.value); render(); };
$('#from').onchange = e => { const v = +e.target.value; setRange(v, Math.max(v, RG.to)); render(); };
$('#to').onchange = e => { const v = +e.target.value; setRange(Math.min(RG.from, v), v); render(); };
FILTERS.forEach(k => $('#f_' + k).onchange = e => { F[k] = e.target.value; if (k === 'stage') fillYG(true); if (k === 'stage' && F.stage && F.stage !== LT && !(F.stage === LT)) LT = F.stage; render(); });
$('#clear').onclick = () => { PST = -1; LAREA = ''; FILTERS.forEach(k => { F[k] = ''; $('#f_' + k).value = ''; }); fillYG(false); setPeriod('m12'); render(); };
$('#filterToggle').onclick = () => { const o = $('.filterbar').classList.toggle('open'); $('#filterToggle').setAttribute('aria-expanded', String(o)); $('#filterToggle').firstChild.nodeValue = o ? 'Done' : 'Filters'; };

/* ---------- recommendations ---------- */
const REASON_ACT = [[/fees/i, 'Share fee plans, sibling and scholarship options early, and show the value: class sizes, subjects and results.'], [/another school/i, 'Compare openly with the schools families name, and invite them to a trial day or a class visit.'],
  [/location|commute/i, 'Share commuting and transport options early, and offer a virtual tour for families who live further away.'], [/curriculum fit|programme/i, 'Offer a pre-application meeting that explains the routes: IPC, IGCSE and A-Level.'],
  [/chinese|bilingual/i, 'Be open about the workload and the support: a trial lesson, supplementary Chinese classes and realistic expectations for new learners.'], [/seat|waiting/i, 'Manage the waiting list actively and offer an alternative intake or track.'],
  [/relocation/i, 'Offer deferral to a later intake and keep the family in a nurture journey.'], [/intake/i, 'Offer flexible start dates and mid-year entry where classes have space.'], [/unreachable/i, 'Use a call, WhatsApp and email cadence at different times of day.'],
  [/assessment/i, 'Offer a bridging term or a re-assessment after supplementary classes rather than a final no.'], [/sibling|scholarship/i, 'Publish clear sibling and scholarship criteria up front.']];
const rAct = x => (REASON_ACT.find(([re]) => re.test(x)) || [0, 'Review these cases with the admissions team and address the objection earlier.'])[1];
function schoolRecos(c) {
  const R = [], add = (area, pri, title, finding, action, impact, drill, w = 0) => R.push({area, pri, title, finding, action, impact, drill: drill || {}, w}), {to, ADM, DR, CH, LK, LV, LR, LRN} = c;
  /* capacity */
  const yg = Object.entries(group(X.enrol.filter(r => r.t === to && fEn(r)), 'yg')).map(([n, r]) => ({n, en: sum(r, 'enrolled'), cp: sum(r, 'cap'), s: r[0].stage, i: r[0].ygi})).map(y => ({...y, u: y.en / y.cp}));
  yg.filter(y => y.u >= .97).sort((p, q) => q.u - p.u).slice(0, 3).forEach(y => add('Enrolment', 1, `${y.n} is almost full (${y.en} of ${y.cp} seats)`, `${pct(y.u, 0)} of seats are taken, so further demand will meet a waiting list.`, 'Open a managed waiting list, check whether an extra class is viable for the next intake, and point families to the other track where it has space.', `${y.cp - y.en} seats left`, {stage: y.s, yg: y.n}, 5e4));
  yg.filter(y => y.u < .62 && [0, 1, 3, 9, 14].includes(y.i)).sort((p, q) => p.u - q.u).slice(0, 2).forEach(y => add('Enrolment', 2, `${y.n} has many empty seats (${pct(y.u, 0)} full)`, `${y.cp - y.en} of ${y.cp} seats are empty, and ${y.n} is an entry point where families normally join.`, 'Focus campaigns, tours and referral offers on this entry year, and review the admissions funnel for the stage.', `${y.cp - y.en} empty seats`, {stage: y.s, yg: y.n}, 4e4));
  const seats = sum(yg, 'cp') - sum(yg, 'en'); if (yg.length > 3 && seats > 0) add('Enrolment', 3, `${n0(seats)} empty seats across the selection`, `${pct(sum(yg, 'en') / sum(yg, 'cp'), 0)} of capacity is used in ${lbl(to)}.`, 'Prioritise the year groups with the most space and use sibling and referral offers to fill them before adding capacity anywhere else.', null, {}, seats * 300);
  /* admissions */
  const f = STEPS.map((_, i) => sum(ADM, r => r.f[i]));
  f.slice(0, 5).map((v, i) => ({i, n: v - f[i + 1]})).sort((p, q) => q.n - p.n).slice(0, 2).forEach((l, k) => {
    const dr = Object.entries(group(DR.filter(r => r.ti === l.i), 'reason')).map(([r, z]) => [r, sum(z, 'n')]).sort((p, q) => q[1] - p[1]), tot = dr.reduce((s, y) => s + y[1], 0); if (l.n < 15 || !dr.length) return;
    add('Admissions', k ? 2 : 1, `Biggest leak: ${DM.trans[l.i]} (${n0(l.n)} families lost)`, `Only ${pct(f[l.i + 1] / f[l.i], 0)} move on at this step. Main reasons: ${dr.slice(0, 2).map(y => `${y[0]} (${pct(y[1] / tot, 0)})`).join(' and ')}.`, rAct(dr[0][0]), `Recovering 10% is about +${Math.max(1, Math.round(l.n * .1 * f[5] / (f[l.i + 1] || 1)))} enrolments`, {pst: l.i}, l.n * 100);
  });
  /* bilingual and dual */
  const lv = DM.levels.map(l => { const z = CH.filter(r => r.level === l); return {l, as: sum(z, 'assessed'), of: sum(z, 'offered'), en: sum(z, 'enrolled'), su: sum(z, 'suppl'), acc: sum(z, 'enrolled') / sum(z, 'offered')}; }).filter(y => y.of >= 12);
  if (lv.length > 1) { const lo = [...lv].sort((p, q) => p.acc - q.acc)[0], hi = [...lv].sort((p, q) => q.acc - p.acc)[0], tot = sum(lv, 'en') / sum(lv, 'of');
    if (hi.acc - lo.acc >= .15) add('Bilingual', 1, `Families assessed as "${lo.l}" accept fewer offers (${pct(lo.acc, 0)})`, `${pct(lo.acc, 0)} of offers are accepted at this level, against ${pct(hi.acc, 0)} for "${hi.l}". The programme is described as rigorous, so concern about the workload is likely.`,
      'Explain the support before the offer: a trial lesson, supplementary Chinese classes from day one, a parent session on what the first term looks like, and examples of children who started without Chinese.', `Reaching the overall ${pct(tot, 0)} would add about +${Math.max(1, Math.round(lo.of * (tot - lo.acc)))} enrolments`, {stage: 'Primary', track: BIL}, lo.of * 400); }
  /* retention */
  const lt = sum(LR, 'n'), lr = Object.entries(group(LR, 'reason')).map(([r, z]) => [r, sum(z, 'n')]).sort((p, q) => q[1] - p[1]);
  if (lt >= 15 && lr.length) add('Retention', 2, `${lr[0][0]} is the top reason students leave`, `${pct(lr[0][1] / lt, 0)} of ${n0(lt)} leavers${lr[1] ? `, then ${lr[1][0]} (${pct(lr[1][1] / lt, 0)})` : ''}. Year 13 graduates are not counted.`,
    /fees/i.test(lr[0][0]) ? 'Review re-enrolment conversations in Term 3: share payment plans and sibling options before families decide.' : /chinese/i.test(lr[0][0]) ? 'Strengthen Chinese support in the first two terms, with a check-in for families who joined without Chinese.' : /relocation/i.test(lr[0][0]) ? 'Offer transfer support to sister schools and keep a path back for families who return.' : /another school/i.test(lr[0][0]) ? 'Ask for exit feedback and hold stay conversations with families flagged at risk, especially at transition years.' : 'Add the reason to the exit interview and review it termly with the heads of stage.', null, {}, lt * 200);
  const ygl = Object.entries(group(X.enrol.filter(r => r.t >= RG.from && r.t <= RG.to && fEn(r)), 'yg')).map(([n, z]) => ({n, s: z[0].stage, lv: sum(z, 'leave'), hc: sum(z, 'enrolled') / new Set(z.map(r => r.t)).size})).filter(y => y.hc >= 20).map(y => ({...y, rate: y.lv / y.hc})), avg = sum(ygl, 'lv') / (sum(ygl, 'hc') || 1);
  ygl.filter(y => y.rate >= avg * 1.5 && y.lv >= 5).sort((p, q) => q.rate - p.rate).slice(0, 2).forEach(y => add('Retention', 2, `${y.n} loses more students than average (${pct(y.rate, 0)} left)`, `${y.lv} students left in the period, against ${pct(avg, 0)} across the selection. Transition years often lose families.`, 'Hold a transition meeting with parents in Term 2, introduce the next stage early, and assign a pastoral contact to families at risk.', `${y.lv} leavers`, {stage: y.s, yg: y.n}, y.lv * 150));
  /* learning */
  const ck = [...new Set(LRN.map(r => r.t))].sort((p, q) => p - q), lastT = ck.at(-1), prevT = ck.at(-2), at = t => Object.entries(group(LRN.filter(r => r.t === t && r.stage !== 'Sixth Form'), 'area')).map(([a, z]) => ({a, as: sum(z, 'assessed'), m: sum(z, 'meeting') / sum(z, 'assessed'), st: z[0].stage}));
  if (lastT !== undefined) { const now = at(lastT), before = prevT !== undefined ? Object.fromEntries(at(prevT).map(y => [y.a, y.m])) : {};
    now.filter(y => y.m < .72 && y.as >= 30).sort((p, q) => p.m - q.m).slice(0, 3).forEach(y => add('Learning', y.m < .65 ? 1 : 2, `${y.a} is below the expected standard (${pct(y.m, 0)} meeting it)`, `${y.st}, ${lbl(lastT)}: ${pct(y.m, 0)} of ${y.as} students are at or above the expected standard${ok(before[y.a]) ? `, ${((y.m - before[y.a]) * 100 >= 0 ? '+' : '') + ((y.m - before[y.a]) * 100).toFixed(1)} pts since ${lbl(prevT)}` : ''}.`,
      /mandarin/i.test(y.a) ? 'Group learners by Chinese level, add short supplementary sessions for beginners, and use the bilingual classes as models for the International track.' : /bahasa/i.test(y.a) ? 'Differentiate by home language and add reading-aloud time for learners who are not native speakers.' : /literacy|english|communication/i.test(y.a) ? 'Add phonics and reading-fluency intervention groups, and share what works with the classes that are doing best.' : /math/i.test(y.a) ? 'Use short diagnostic checks each fortnight, regroup for the weakest topics and share the best classes\' approach.' : 'Review the assessment evidence with the subject lead, pick the two weakest topics and agree a targeted plan before the next checkpoint.', null, {lt: y.st, area: y.a, stage: y.st}, 4e4));
    now.filter(y => ok(before[y.a]) && y.m - before[y.a] <= -.04 && y.as >= 30).sort((p, q) => (p.m - before[p.a]) - (q.m - before[q.a])).slice(0, 2).forEach(y => add('Learning', 2, `${y.a} fell ${(Math.abs(y.m - before[y.a]) * 100).toFixed(1)} points since ${lbl(prevT)}`, `${y.st}: ${pct(y.m, 0)} now, against ${pct(before[y.a], 0)} at the previous checkpoint.`, 'Check whether this is seasonal (autumn checkpoints are usually lower) or a real dip, then review the units taught since the last checkpoint.', null, {lt: y.st, area: y.a, stage: y.st}, 3e4)); }
  const man = ['Preschool', 'Primary'].map(s => { const z = LRN.filter(r => r.stage === s && r.t === lastT && /mandarin|communication/i.test(r.area)); const a = z.filter(r => r.track === INT), b = z.filter(r => r.track === BIL); return {s, a: sum(a, 'meeting') / sum(a, 'assessed'), b: sum(b, 'meeting') / sum(b, 'assessed')}; }).filter(y => ok(y.a) && ok(y.b) && y.b - y.a >= .2)[0];
  if (man) add('Learning', 2, `Mandarin: ${pct(man.b, 0)} in the bilingual track against ${pct(man.a, 0)} in International (${man.s})`, 'Both tracks study Mandarin, but the International track is well behind. This is expected, and it is also where support has the most room to help.', 'Offer optional supplementary Mandarin to the International track, base the groups on assessed level rather than year, and tell families what progress to expect.', null, {lt: man.s, area: 'Mandarin', stage: man.s}, 2e4);
  const six = Object.entries(group(LRN.filter(r => r.stage === 'Sixth Form' && r.t === lastT), 'area')).map(([a, z]) => ({a, n: sum(z, 'assessed'), m: sum(z, 'meeting') / sum(z, 'assessed')}));
  six.filter(y => y.n < 8 && y.n > 0).sort((p, q) => p.n - q.n).slice(0, 2).forEach(y => add('Learning', 2, `${y.a} has a small Sixth Form class (${y.n} students)`, `Only ${y.n} students take this option in ${lbl(lastT)}, which may not be sustainable.`, 'Review viability: combine Year 12 and 13 teaching, share a teacher with another option, or confirm demand early during option choices.', `${y.n} students`, {lt: 'Sixth Form', area: y.a, stage: 'Sixth Form'}, 1e4));
  /* what families like */
  const fa = Object.entries(group(LK, 'factor')).map(([x, z]) => ({x, ne: sum(z, 'ne'), nd: sum(z, 'nd')})), TE = sum(fa, 'ne'), TD = sum(fa, 'nd');
  if (TE >= 30 && TD >= 20) { const top = [...fa].sort((p, q) => q.ne - p.ne).slice(0, 3), hol = fa.filter(y => y.nd / TD > .07 && (y.nd / TD) / ((y.ne / TE) || .001) >= 1.3).sort((p, q) => (q.nd / TD) / ((q.ne / TE) || .001) - (p.nd / TD) / ((p.ne / TE) || .001))[0];
    add('Admissions', 3, `Lead with what enrolled families like: ${top.map(y => y.x.split(' (')[0]).join(', ')}`, `${top.map(y => `${y.x} (${pct(y.ne / TE, 0)})`).join('; ')} are mentioned most by families who enrolled.`, 'Build tours, open days and follow-up messages around these points, and ask each family which matters most to them.', null, {}, 1e4);
    if (hol) add('Admissions', 3, `"${hol.x}" attracts families who still decline`, `${pct(hol.nd / TD, 0)} of declining families mention it, against ${pct(hol.ne / TE, 0)} of enrolled families.`, 'Interest alone is not closing: pair it with fee options, a trial day or a conversation with a current parent.', null, {}, 5e3); }
  return R;
}

/* ---------- drawing ---------- */
const KP = (c, fn, a) => fn;
function render() { try { draw(); $('#status').textContent = ''; } catch (e) { console.error(e); $('#status').textContent = `Could not draw the page (${e.message}). Click Clear filters to reset.`; } }
function draw() {
  const {from, to} = RG, nAct = FILTERS.filter(k => F[k]).length; $('#filterCount').textContent = nAct || '';
  const ADM = inRG(X.adm, fSt), DR = inRG(X.drops, fSt), LK = inRG(X.likes, fSt), LV = inRG(X.enrol, fEn), LR = inRG(X.leave, fSt), CH = inRG(X.chn, r => (!F.stage || r.stage === F.stage) && F.track !== INT), LRN = inRG(X.learn, fSt);
  const snap = (t, f = fEn) => X.enrol.filter(r => r.t === t && f(r)), en = t => sum(snap(t), 'enrolled'), cp = t => sum(snap(t), 'cap'), has = X.enrol.some(r => r.t === to - 12);
  const join = (a, b) => sum(X.enrol.filter(r => fEn(r) && r.t >= a && r.t <= b), 'join'), leave = (a, b) => sum(X.enrol.filter(r => fEn(r) && r.t >= a && r.t <= b), 'leave');
  const conv = (a, b) => { const z = X.adm.filter(r => fSt(r) && r.t >= a && r.t <= b); return pctOr(sum(z, r => r.f[5]), sum(z, r => r.f[0])); };
  const bil = t => { const z = X.enrol.filter(r => r.t === t && ['Preschool', 'Primary'].includes(r.stage) && (!F.stage || r.stage === F.stage) && (!F.yg || r.yg === F.yg)); return pctOr(sum(z.filter(r => r.track === BIL), 'enrolled'), sum(z, 'enrolled')); };
  const meet = (a, b) => { const z = X.learn.filter(r => fSt(r) && r.t >= a && r.t <= b && (F.stage || r.stage !== 'Sixth Form')); return pctOr(sum(z, 'meeting'), sum(z, 'assessed')); };
  const allT = [...new Set(X.enrol.map(r => r.t))].sort((p, q) => p - q), ckT = [...new Set(X.learn.map(r => r.t))].sort((p, q) => p - q), hi = a => Math.max(a.reduce((i, t, k) => t <= to ? k : i, -1), 0), z0 = v => ok(v) ? v : 0;
  const kp = [
    ['Students enrolled', n0(en(to)), delta(en(to), en(to - 12), 'rel', has), allT.map(en), allT], ['Capacity used', pct(en(to) / cp(to)), delta(en(to) / cp(to), en(to - 12) / cp(to - 12), 'pts', has), allT.map(t => z0(en(t) / cp(t))), allT],
    ['New starters', n0(join(from, to)), delta(join(from, to), join(from - 12, to - 12), 'rel', has), allT.map(t => join(t, t)), allT], ['Leavers', n0(leave(from, to)), delta(leave(from, to), leave(from - 12, to - 12), 'rel', has, false), allT.map(t => leave(t, t)), allT],
    ['Enquiry to enrolled', pct(conv(from, to)), delta(conv(from, to), conv(from - 12, to - 12), 'pts', has), allT.map(t => z0(conv(t, t))), allT], ['Bilingual & Dual share', pct(bil(to), 0), delta(bil(to), bil(to - 12), 'pts', has), allT.map(t => z0(bil(t))), allT],
    ['Meeting expected standard', pct(meet(from, to)), delta(meet(from, to), meet(from - 12, to - 12), 'pts', X.learn.some(r => r.t >= from - 12 && r.t <= to - 12)), ckT.map(t => z0(meet(t, t))), ckT]];
  $('#kpis').innerHTML = kp.map(k => `<div class="kpi"><div class="l">${k[0]}</div><div class="v">${k[1]}</div><div class="d" title="Compared with the same period last year">${k[2]}</div>${spark(k[3].map(z0), hi(k[4]))}</div>`).join('');
  $('#sub').textContent = `${lbl(from)} to ${lbl(to)} \u00b7 Preschool, Primary, Secondary and Sixth Form${F.stage || F.yg || F.track ? ' \u00b7 ' + [F.stage, F.yg, F.track].filter(Boolean).join(', ') : ''}`;
  const side = !!F.yg; $('#schNote').textContent = side ? 'Admissions, learning and retention reasons are recorded by stage and track, not by year group, so the year group filter applies to enrolment only.' : '';

  /* ---- enrolment and capacity ---- */
  const ts = [...new Set(X.enrol.filter(r => r.t >= from && r.t <= to).map(r => r.t))].sort((p, q) => p - q), eg = group(X.enrol.filter(fEn), 't');
  const stSum = (t, s, k) => sum((eg[t] || []).filter(r => !s || r.stage === s), k);
  mkc('chTrend', {data: {labels: ts.map(lbl), datasets: [...STG.map((s, i) => ({type: 'bar', order: 1, label: s, stack: 's', backgroundColor: PAL[i], data: ts.map(t => stSum(t, s, 'enrolled'))})),
    {type: 'line', order: 0, label: 'Capacity', borderColor: cssv('--ink'), backgroundColor: cssv('--ink'), borderDash: [6, 4], pointBorderColor: C.surface, pointBorderWidth: 1.5, borderWidth: 2.5, pointRadius: 3, data: ts.map(t => stSum(t, '', 'cap'))}]},
    options: bo(i => `${n0(stSum(ts[i], '', 'enrolled'))} of ${n0(stSum(ts[i], '', 'cap'))} seats \u00b7 ${pct(stSum(ts[i], '', 'enrolled') / stSum(ts[i], '', 'cap'), 0)} full`, {scales: {x: {stacked: true, grid: {display: false}}, y: {stacked: true, grid: {color: C.grid}, beginAtZero: true}}})});
  const ygs = Object.entries(group(snap(to), 'yg')).map(([n, r]) => ({n, s: r[0].stage, i: r[0].ygi, en: sum(r, 'enrolled'), cp: sum(r, 'cap'), b: sum(r.filter(x => x.track === BIL), 'enrolled')})).sort((p, q) => p.i - q.i).map(y => ({...y, u: y.en / y.cp}));
  mkc('chUtil', {type: 'bar', data: {labels: ygs.map(y => y.n), datasets: [{label: 'Capacity used', data: ygs.map(y => y.u * 100), backgroundColor: ygs.map(y => y.u > .97 ? C.coral : y.u >= .65 ? C.teal : C.saffron)}]},
    options: bo(i => `${n0(ygs[i].en)} of ${n0(ygs[i].cp)} seats`, {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {padding: 10, callbacks: {label: c => `${val(c).toFixed(0)}% of seats used`, footer: it => `${n0(ygs[it[0].dataIndex].en)} of ${n0(ygs[it[0].dataIndex].cp)} seats`}}}, scales: {x: {grid: {color: C.grid}, beginAtZero: true, max: 110, ticks: {callback: v => v + '%'}}, y: {grid: {display: false}}}})});
  const ygR = Object.entries(group(X.enrol.filter(r => fEn(r)), 'yg')).map(([n, z]) => { const at = z.filter(r => r.t === to), ly = z.filter(r => r.t === to - 12), r2 = z.filter(r => r.t >= from && r.t <= to), e = sum(at, 'enrolled');
    return {_d: {stage: z[0].stage, yg: n}, i: z[0].ygi, n, s: z[0].stage, en: e, cp: sum(at, 'cap'), u: e / sum(at, 'cap'), bi: sum(at.filter(r => r.track === BIL), 'enrolled'), jn: sum(r2, 'join'), lv: sum(r2, 'leave'), ch: ly.length ? e / sum(ly, 'enrolled') - 1 : NaN}; }).filter(y => y.cp > 0);
  tbl('#tYG', [{h: 'Year group', k: 'i', f: r => `${r.n}<small>${r.s}</small>`}, {h: 'Enrolled', k: 'en', f: r => n0(r.en)}, {h: 'Capacity', k: 'cp', f: r => n0(r.cp)}, {h: 'Seats used', k: 'u', f: r => barPct(r.u)}, {h: 'Bilingual & Dual', k: 'bi', f: r => r.bi ? `${n0(r.bi)} (${pct(r.bi / r.en, 0)})` : '\u2014'},
    {h: 'Joiners', k: 'jn', f: r => n0(r.jn)}, {h: 'Leavers', k: 'lv', f: r => n0(r.lv)}, {h: 'vs last year', k: 'ch', f: r => ok(r.ch) ? `<span class="${r.ch >= 0 ? 'up2' : 'dn2'}">${r.ch >= 0 ? '+' : ''}${(r.ch * 100).toFixed(1)}%</span>` : '\u2014'}], ygR, 'i', 1);

  /* ---- admissions ---- */
  const fn = STEPS.map((_, i) => sum(ADM, r => r.f[i]));
  $('#adFunnel').innerHTML = fn[0] ? '<div class="stgh"><span>Step</span><span></span><span>Families</span><span>% of enquiries</span><span>Step</span><span>Lost</span></div>' + STEPS.map((s, i) => `<button class="stg${i && PST === i - 1 ? ' on' : ''}" data-i="${i - 1}"${i ? '' : ' disabled'}><span>${s}</span><span class="b"><i style="width:${Math.max(2, fn[i] / fn[0] * 100)}%"></i></span><em>${n0(fn[i])}</em><em>${pct(fn[i] / fn[0], 0)}</em><em>${i ? pct(fn[i] / fn[i - 1], 0) : ''}</em><em class="dn2">${i ? n0(fn[i - 1] - fn[i]) : ''}</em></button>`).join('') : '<p class="empty">No admissions data for this selection.</p>';
  $('#reasonTitle').textContent = PST < 0 ? 'Why families drop out (all steps)' : `Why families drop out: ${DM.trans[PST]}`;
  $('#adChips').innerHTML = [['All steps', -1], ...DM.trans.map((s, i) => [s, i])].map(([s, i]) => `<button data-i="${i}" aria-pressed="${PST === i}">${s}</button>`).join('');
  const dr = Object.entries(group(PST < 0 ? DR : DR.filter(r => r.ti === PST), 'reason')).map(([r, z]) => ({r, n: sum(z, 'n'), z})).sort((p, q) => q.n - p.n), dt = sum(dr, 'n');
  mkc('chReasons', {type: 'bar', data: {labels: dr.map(y => y.r), datasets: [{label: 'Families lost', data: dr.map(y => y.n), backgroundColor: C.coral}]}, options: bo(null, {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {padding: 10, callbacks: {label: c => `${n0(val(c))} families`, footer: it => { const y = dr[it[0].dataIndex], t = Object.entries(group(y.z, 'ti')).map(([k, q]) => [+k, sum(q, 'n')]).sort((p, q) => q[1] - p[1])[0]; return `${pct(y.n / dt, 0)} of families lost${PST < 0 && t ? ' \u00b7 mostly ' + DM.trans[t[0]] : ''}`; }}}}, scales: hscales(false)})});
  const fa = Object.entries(group(LK, 'factor')).map(([x, z]) => ({x, ne: sum(z, 'ne'), nd: sum(z, 'nd')})).sort((p, q) => q.ne - p.ne), TE = sum(fa, 'ne'), TD = sum(fa, 'nd');
  const lc = {type: 'bar', data: {labels: fa.map(y => y.x), datasets: [{label: 'Families who enrolled', backgroundColor: C.teal, data: fa.map(y => TE ? y.ne / TE * 100 : 0)}, {label: 'Families who declined', backgroundColor: C.saffron, data: fa.map(y => TD ? y.nd / TD * 100 : 0)}]}, options: bo(null, {indexAxis: 'y', scales: hscales(false, {ticks: {callback: v => v + '%'}})})};
  lc.options.plugins.tooltip.callbacks = {label: c => `${c.dataset.label}: ${val(c).toFixed(1)}% of mentions (${n0(c.datasetIndex ? fa[c.dataIndex].nd : fa[c.dataIndex].ne)})`}; mkc('chLikes', lc);

  /* ---- bilingual and dual programme ---- */
  const bz = ['Preschool', 'Primary'].includes(F.stage) || !F.stage, lvR = DM.levels.map(l => { const z = CH.filter(r => r.level === l); return {l, as: sum(z, 'assessed'), of: sum(z, 'offered'), en: sum(z, 'enrolled'), su: sum(z, 'suppl'), offr: sum(z, 'offered') / sum(z, 'assessed'), acc: sum(z, 'enrolled') / sum(z, 'offered'), sp: sum(z, 'suppl') / sum(z, 'enrolled')}; });
  $('#bilNote').textContent = bz && F.track !== INT ? 'Families applying to the bilingual programme are interviewed and complete a short assessment of Chinese level. Rates below follow that assessment.' : 'The Bilingual & Dual programme runs in preschool and Years 1 to 6. Choose Preschool, Primary or All stages, and a track other than International.';
  tbl('#tCh', [{h: 'Chinese level at assessment', k: 'l'}, {h: 'Assessed', k: 'as', f: r => n0(r.as)}, {h: 'Offered', k: 'of', f: r => n0(r.of)}, {h: 'Enrolled', k: 'en', f: r => n0(r.en)}, {h: 'Offer rate', k: 'offr', f: r => pct(r.offr, 0)}, {h: 'Accepted', k: 'acc', f: r => pct(r.acc, 0)}, {h: 'Taking extra Chinese classes', k: 'sp', f: r => pct(r.sp, 0)}], lvR.filter(r => r.as > 0 || bz), 'as');
  mkc('chChn', {type: 'bar', data: {labels: lvR.map(r => r.l), datasets: [{label: 'Offer rate', backgroundColor: C.mint, data: lvR.map(r => z0(r.offr) * 100)}, {label: 'Accepted', backgroundColor: C.teal, data: lvR.map(r => z0(r.acc) * 100)}, {label: 'Taking extra Chinese classes', backgroundColor: C.saffron, data: lvR.map(r => z0(r.sp) * 100)}]},
    options: bo(null, {scales: {x: {grid: {display: false}}, y: {grid: {color: C.grid}, beginAtZero: true, max: 100, ticks: {callback: v => v + '%'}}}})}); charts.chChn.options.plugins.tooltip.callbacks.label = c => `${c.dataset.label}: ${val(c).toFixed(0)}%`;
  const trk = DM.tracks.map(t => { const z = X.enrol.filter(r => r.t === to && r.track === t && ['Preschool', 'Primary'].includes(r.stage) && (!F.stage || r.stage === F.stage)), z2 = X.enrol.filter(r => r.t >= from && r.t <= to && r.track === t && ['Preschool', 'Primary'].includes(r.stage) && (!F.stage || r.stage === F.stage)), m = LRN.filter(r => r.track === t && /mandarin|communication/i.test(r.area) && ['Preschool', 'Primary'].includes(r.stage) && (!F.stage || r.stage === F.stage));
    return {t, en: sum(z, 'enrolled'), u: sum(z, 'enrolled') / sum(z, 'cap'), lv: sum(z2, 'leave'), rate: sum(z2, 'leave') / (sum(z2, 'enrolled') / new Set(z2.map(r => r.t)).size || 1), mm: sum(m, 'meeting') / sum(m, 'assessed')}; });
  tbl('#tTrk', [{h: 'Track (preschool and primary)', k: 't'}, {h: 'Enrolled', k: 'en', f: r => n0(r.en)}, {h: 'Seats used', k: 'u', f: r => barPct(r.u)}, {h: 'Leavers', k: 'lv', f: r => n0(r.lv)}, {h: 'Leavers per student', k: 'rate', f: r => pct(r.rate, 1)}, {h: 'Mandarin or language meeting standard', k: 'mm', f: r => pct(r.mm, 0)}], trk, 'en');

  /* ---- learning areas ---- */
  if (F.stage && F.stage !== LT) LT = F.stage; $('#lTabs').innerHTML = STG.map(s => `<button data-s="${s}" aria-pressed="${s === LT}">${s}</button>`).join('');
  const ar = DM.areas.filter(a => a[0] === STG.indexOf(LT)).map(a => a[1]), two = ['Preschool', 'Primary'].includes(LT) && !F.track, lrn = LRN.filter(r => r.stage === LT), cks = [...new Set(lrn.map(r => r.t))].sort((p, q) => p - q), lastC = cks.at(-1), prevC = cks.at(-2);
  const mv = (rows, a) => { const z = rows.filter(r => r.area === a); return pctOr(sum(z, 'meeting'), sum(z, 'assessed')); }, last = lrn.filter(r => r.t === lastC), prv = lrn.filter(r => r.t === prevC);
  const six = LT === 'Sixth Form', lab = six ? 'Predicted A*\u2013B' : 'Meeting expected standard';
  const ds = (two ? DM.tracks : [F.track || (LT === 'Secondary' || six ? INT : '')]).map((t, i) => ({label: two ? t : lab, backgroundColor: two ? [C.teal, C.saffron][i] : C.teal, data: ar.map(a => z0(mv(t ? last.filter(r => r.track === t) : last, a)) * 100)}));
  mkc('chArea', {type: 'bar', data: {labels: ar, datasets: ds}, options: bo(null, {indexAxis: 'y', onClick: (e, els) => { if (els.length) { LAREA = ar[els[0].index]; render(); } }, scales: {x: {grid: {color: C.grid}, beginAtZero: true, max: 100, ticks: {callback: v => v + '%'}}, y: {grid: {display: false}}}})});
  charts.chArea.options.plugins.tooltip.callbacks = {label: c => `${c.dataset.label}: ${val(c).toFixed(0)}%`, footer: it => { const a = ar[it[0].dataIndex]; return `${n0(sum(last.filter(r => r.area === a), 'assessed'))} students${AREA_NOTE[a] ? ' \u00b7 ' + AREA_NOTE[a] : ''}`; }};
  $('#areaTitle').textContent = `${LT}: ${six ? 'option take-up and predicted grades' : 'learning areas and subjects'}`; $('#areaNote').textContent = lastC !== undefined ? `Latest checkpoint in the range: ${lbl(lastC)}. ${six ? 'Share of students predicted A* to B in each option.' : 'Share of students at or above the expected standard.'} Click a bar or row to see its trend.` : 'No assessments in this date range. Checkpoints fall in March, June, October and December.';
  const aRows = ar.map(a => { const m = mv(last, a), p = mv(prv, a), n = sum(last.filter(r => r.area === a), 'assessed'); return {_d: {area: a, lt: LT}, a, n, m, d: ok(m) && ok(p) ? m - p : NaN, mi: mv(last.filter(r => r.track === INT), a), mb: mv(last.filter(r => r.track === BIL), a),
    fl: six ? (n && n < 8 ? 'Small class' : '') : (m < .7 ? 'Below 70%' : '')}; }).filter(r => r.n > 0);
  tbl('#tArea', [{h: six ? 'Option' : 'Area or subject', k: 'a', f: r => `${escH(r.a)}${AREA_NOTE[r.a] ? `<small>${escH(AREA_NOTE[r.a])}</small>` : ''}`}, {h: six ? 'Students' : 'Assessed', k: 'n', f: r => n0(r.n)}, {h: six ? 'Predicted A*\u2013B' : 'Meeting standard', k: 'm', f: r => pct(r.m, 0)},
    {h: prevC !== undefined ? `Change since ${lbl(prevC)}` : 'Change', k: 'd', f: r => ok(r.d) ? `<span class="${r.d >= 0 ? 'up2' : 'dn2'}">${r.d >= 0 ? '+' : ''}${(r.d * 100).toFixed(1)} pts</span>` : '\u2014'}, ...(two ? [{h: 'International', k: 'mi', f: r => pct(r.mi, 0)}, {h: 'Bilingual & Dual', k: 'mb', f: r => pct(r.mb, 0)}] : []), {h: 'Flag', k: 'fl', f: r => r.fl ? `<span class="${six ? 'mid' : 'low'}">${r.fl}</span>` : ''}], aRows, 'm', 1);
  if (!aRows.some(r => r.a === LAREA)) LAREA = (aRows.length ? [...aRows].sort((p, q) => p.m - q.m)[0].a : '');
  const tr = lrn.filter(r => r.area === LAREA), tt = [...new Set(LRN.concat(X.learn.filter(r => fSt(r) && r.stage === LT && r.t <= to)).map(r => r.t))].sort((p, q) => p - q);
  const all = X.learn.filter(r => fSt(r) && r.stage === LT && r.area === LAREA && r.t <= to), tk = [...new Set(all.map(r => r.t))].sort((p, q) => p - q);
  mkc('chTrendArea', {type: 'line', data: {labels: tk.map(lbl), datasets: (two ? DM.tracks : [F.track || INT]).map((t, i) => ({label: two || F.track ? t : lab, borderColor: [C.teal, C.saffron][i], backgroundColor: [C.teal, C.saffron][i], borderWidth: 2.5, pointRadius: 4, tension: .25, data: tk.map(k => z0(mv(all.filter(r => r.t === k && (r.track === t || !(two || F.track))), LAREA)) * 100)}))},
    options: bo(null, {scales: {x: {grid: {display: false}}, y: {grid: {color: C.grid}, min: 0, max: 100, ticks: {callback: v => v + '%'}}}})}); charts.chTrendArea.options.plugins.tooltip.callbacks.label = c => `${c.dataset.label}: ${val(c).toFixed(0)}%`;
  $('#trendTitle').textContent = LAREA ? `Trend: ${LAREA}` : 'Trend';

  /* ---- retention ---- */
  const lr = Object.entries(group(LR, 'reason')).map(([r, z]) => [r, sum(z, 'n')]).sort((p, q) => q[1] - p[1]), lt = sum(lr.map(y => ({n: y[1]})), 'n');
  mkc('chLeave', {type: 'bar', data: {labels: lr.map(y => y[0]), datasets: [{label: 'Students who left', data: lr.map(y => y[1]), backgroundColor: C.coral}]}, options: bo(i => `${pct(lr[i][1] / lt, 0)} of leavers`, {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {padding: 10, callbacks: {label: c => `${n0(val(c))} students`, footer: it => `${pct(lr[it[0].dataIndex][1] / lt, 0)} of leavers`}}}, scales: hscales(false)})});
  const lg = Object.entries(group(LV, 'yg')).map(([n, z]) => { const hc = sum(z, 'enrolled') / new Set(z.map(r => r.t)).size; return {n, i: z[0].ygi, lv: sum(z, 'leave'), gr: sum(z, 'grad'), rate: sum(z, 'leave') / hc}; }).sort((p, q) => p.i - q.i);
  mkc('chLeaveYG', {type: 'bar', data: {labels: lg.map(y => y.n), datasets: [{label: 'Leavers per 100 students', data: lg.map(y => y.rate * 100), backgroundColor: lg.map(y => y.rate > .12 ? C.coral : C.teal)}]}, options: bo(null, {plugins: {legend: {display: false}, tooltip: {padding: 10, callbacks: {label: c => `${val(c).toFixed(1)} leavers per 100 students`, footer: it => `${n0(lg[it[0].dataIndex].lv)} students left${lg[it[0].dataIndex].gr ? ' \u00b7 ' + n0(lg[it[0].dataIndex].gr) + ' graduated' : ''}`}}}})});

  /* ---- recommendations ---- */
  RECOS = schoolRecos({to, ADM, DR, CH, LK, LV, LR, LRN}).sort((p, q) => p.pri - q.pri || q.w - p.w); drawTabs(); drawRecos();
  const top = RECOS.find(r => r.pri === 1);
  $('#headline').textContent = `${lbl(to)}: ${n0(en(to))} students across ${new Set(snap(to).map(r => r.yg)).size} year groups, ${pct(en(to) / cp(to), 0)} of capacity. ${fn[0] ? `${pct(fn[5] / fn[0], 0)} of enquiries became enrolments in the period. ` : ''}${top ? 'Top priority: ' + top.title + '.' : ''}`;
}

/* ---------- recommendation list, tabs and interactions ---------- */
let RECOS = []; const OPEN = new Set(), AREAS = ['All', 'Enrolment', 'Admissions', 'Bilingual', 'Learning', 'Retention'], PRI = {1: ['High priority', 'p1'], 2: ['Medium priority', 'p2'], 3: ['Opportunity', 'p3']};
function drawTabs() { $('#recoTabs').innerHTML = AREAS.map(t => `<button data-t="${t}" aria-pressed="${t === PTAB}">${t} <span>${t === 'All' ? RECOS.length : RECOS.filter(r => r.area === t).length}</span></button>`).join(''); }
function drawRecos() {
  const list = RECOS.filter(r => PTAB === 'All' || r.area === PTAB);
  $('#recoList').innerHTML = list.length ? list.map(r => `<details class="reco ${PRI[r.pri][1]}" data-k="${escH(r.title)}"${OPEN.has(r.title) ? ' open' : ''}><summary><span class="rtitle">${escH(r.title)}</span><span class="rtag">${r.area}</span><span class="rpri">${PRI[r.pri][0]}</span></summary><div class="rbody"><p>${escH(r.finding)}</p><p><b>Recommended action:</b> ${escH(r.action)}</p>${r.impact ? `<p class="imp">${escH(r.impact)}</p>` : ''}<button class="btn ghost go" data-i="${RECOS.indexOf(r)}">Show me the data</button></div></details>`).join('')
    : '<p class="empty">No clear issues found for this selection. Widen the date range or clear the filters to look elsewhere.</p>';
}
$('#recoTabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { PTAB = b.dataset.t; drawTabs(); drawRecos(); } });
$('#recoList').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.k) d.open ? OPEN.add(d.dataset.k) : OPEN.delete(d.dataset.k); }, true);
$('#recoList').addEventListener('click', e => { const b = e.target.closest('button.go'); if (!b) return; const r = RECOS[+b.dataset.i]; focus(r.drill, {Enrolment: '#enrolment', Admissions: '#admissions', Bilingual: '#bilingual', Learning: '#learning', Retention: '#retention'}[r.area]); });
$('#recoExpand').addEventListener('click', () => { RECOS.forEach(r => OPEN.add(r.title)); drawRecos(); }); $('#recoCollapse').addEventListener('click', () => { OPEN.clear(); drawRecos(); });
$('#recoCopy').addEventListener('click', async e => { const btn = e.currentTarget, list = RECOS.filter(r => PTAB === 'All' || r.area === PTAB);
  const txt = `HELP International School recommendations: ${$('#sub').textContent}\n\n` + list.map((r, i) => `${i + 1}. [${r.area}, ${PRI[r.pri][0]}] ${r.title}\n   ${r.finding}\n   Action: ${r.action}${r.impact ? '\n   Impact: ' + r.impact : ''}`).join('\n\n') + '\n\nImpact figures are indicative estimates, not forecasts.';
  try { await navigator.clipboard.writeText(txt); btn.textContent = 'Copied'; } catch { btn.textContent = 'Copy not available here'; } setTimeout(() => { btn.textContent = 'Copy summary'; }, 2000); });
$('#adFunnel').addEventListener('click', e => { const b = e.target.closest('button.stg'); if (b && +b.dataset.i >= 0) { PST = PST === +b.dataset.i ? -1 : +b.dataset.i; render(); } });
$('#adChips').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { PST = +b.dataset.i; render(); } });
$('#lTabs').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { LT = b.dataset.s; LAREA = ''; render(); } });
async function boot() { setupSettings(render); init(); }
