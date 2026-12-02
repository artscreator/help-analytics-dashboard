/* Help University dashboard: filters, date range, file upload (xlsx/xls/csv), sortable tables. */
let D = prep(DEMO), F = {from: 0, to: 0, faculty: '', level: '', mode: '', programme: '', team: '', rep: '', channel: ''}, usingDemo = true;
const charts = {}, TB = {}; let PROGS = [];

/* ---------- filters ---------- */
const fE = r => (!F.faculty || r.faculty === F.faculty) && (!F.level || r.level === F.level) && (!F.mode || r.mode === F.mode) && (!F.programme || r.programme === F.programme);
const fS = r => (!F.team || r.team === F.team) && (!F.rep || r.rep === F.rep), fC = r => !F.channel || r.channel === F.channel;
function agg(a, b) {
  const E = D.enrol.filter(r => fE(r) && inR(r, a, b)), S = D.sales.filter(r => fS(r) && inR(r, a, b)), Ch = D.channels.filter(r => fC(r) && inR(r, a, b));
  return {E, S, Ch, enrolled: sum(E, 'enrolled'), target: sum(E, 'target'), offers: sum(E, 'offers'), rev: sum(E, r => r.enrolled * r.fee),
    sEn: sum(S, 'enrolments'), sTg: sum(S, 'target'), spend: sum(Ch, 'spend'), cEn: sum(Ch, 'enrolments')};
}

/* ---------- rendering ---------- */
function spark(vals, hi) {
  if (vals.length < 2) return '';
  const w = 140, h = 28, mn = Math.min(...vals), mx = Math.max(...vals), p = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 6)]);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" style="stroke:var(--spark)" stroke-width="1.5" points="${p.map(x => x.join(',')).join(' ')}"/><circle cx="${p[hi][0]}" cy="${p[hi][1]}" r="3" style="fill:var(--saffron)"/></svg>`;
}
function delta(cur, prev, kind, has, goodUp = true) {
  if (!has || !ok(cur) || !ok(prev) || prev === 0) return '<span>No data for the same period last year</span>';
  const d = kind === 'pts' ? (cur - prev) * 100 : (cur / prev - 1) * 100;
  return `<span class="${(d >= 0) === goodUp ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}${kind === 'pts' ? ' pts' : '%'}</span> vs last year`;
}
const bar = v => !ok(v) ? '—' : `<span class="${cls(v)}">${pct(v, 0)}</span><span class="bar"><i class="fill-${cls(v)}" style="width:${Math.min(v, 1.3) / 1.3 * 100}%"></i></span>`;
function tbl(id, cols, rows, def) { const s = TB[id] ??= {k: def, d: -1}; Object.assign(s, {cols, rows}); drawT(id); }
function drawT(id) {
  const {cols, rows, k, d} = TB[id], sorted = [...rows].sort((x, y) => (typeof x[k] === 'string' ? x[k].localeCompare(y[k]) : (x[k] || 0) - (y[k] || 0)) * d);
  $(id).innerHTML = `<tr>${cols.map(c => `<th data-k="${c.k}" tabindex="0" aria-sort="${c.k === k ? (d < 0 ? 'descending' : 'ascending') : 'none'}">${c.h}${c.k === k ? (d < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr>` +
    (sorted.length ? sorted.map(r => `<tr${r._d ? ` data-d="${encodeURIComponent(JSON.stringify(r._d))}" title="Click to focus on this row"` : ''}>${cols.map(c => `<td>${c.f ? c.f(r) : r[c.k]}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="empty">No rows for these filters. Widen the date range, clear filters or upload data.</td></tr>`);
}
const mk = (id, cfg) => { charts[id]?.destroy(); charts[id] = new Chart($('#' + id), cfg); };

const val = c => c.chart.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y;
const bo = (footer, o = {}) => ({maintainAspectRatio: false,
  plugins: {legend: {position: 'bottom', labels: {boxWidth: 12, usePointStyle: true}}, tooltip: {padding: 10, filter: c => val(c) !== 0, callbacks: {label: c => `${c.dataset.label}: ${n0(val(c))}`, footer: footer ? it => footer(it[0].dataIndex) : undefined}}},
  scales: {x: {grid: {display: false}}, y: {grid: {color: C.grid}, beginAtZero: true}}, ...o});
const onl = rows => sum(rows.filter(r => r.mode === ONLINE), 'enrolled') / sum(rows, 'enrolled');

function draw() {
  const nAct = FILTERS.filter(k => F[k]).length; $('#filterCount').textContent = nAct || '';
  if (!ok(F.from) || !ok(F.to)) setPeriod('ytd');
  const {from, to} = F, a = agg(from, to), p = agg(from - 12, to - 12);
  const hE = p.E.length > 0, hS = p.S.length > 0, hC = p.Ch.length > 0;
  const eAll = byT(D.enrol.filter(fE)), sAll = byT(D.sales.filter(fS)), cAll = byT(D.channels.filter(fC));
  const hi = g => Math.max(g.reduce((i, x, k) => x.t <= to ? k : i, -1), 0);
  const kpi = [
    ['Students enrolled', n0(a.enrolled), delta(a.enrolled, p.enrolled, 'rel', hE), eAll.map(x => sum(x.r, 'enrolled')), eAll],
    ['Enrolment vs target', pct(a.enrolled / a.target), delta(a.enrolled / a.target, p.enrolled / p.target, 'pts', hE), eAll.map(x => sum(x.r, 'enrolled') / sum(x.r, 'target')), eAll],
    ['Offer to enrolment', pct(a.enrolled / a.offers), delta(a.enrolled / a.offers, p.enrolled / p.offers, 'pts', hE), eAll.map(x => sum(x.r, 'enrolled') / sum(x.r, 'offers')), eAll],
    ['Online', pct(onl(a.E)), delta(onl(a.E), onl(p.E), 'pts', hE), eAll.map(x => onl(x.r)), eAll],
    ['Revenue', rm(a.rev), delta(a.rev, p.rev, 'rel', hE), eAll.map(x => sum(x.r, y => y.enrolled * y.fee)), eAll],
    ['Sales vs target', pct(a.sEn / a.sTg), delta(a.sEn / a.sTg, p.sEn / p.sTg, 'pts', hS), sAll.map(x => sum(x.r, 'enrolments') / sum(x.r, 'target')), sAll],
    ['Cost per enrolment', ok(a.spend / a.cEn) ? 'RM ' + n0(a.spend / a.cEn) : '—', delta(a.spend / a.cEn, p.spend / p.cEn, 'rel', hC, false), cAll.map(x => sum(x.r, 'spend') / sum(x.r, 'enrolments')), cAll]];
  $('#kpis').innerHTML = kpi.map(k => `<div class="kpi"><div class="l">${k[0]}</div><div class="v">${k[1]}</div><div class="d" title="Compared with the same period last year">${k[2]}</div>${spark(k[3].map(v => ok(v) ? v : 0), hi(k[4]))}</div>`).join('');

  const teamS = Object.entries(group(D.sales.filter(r => inR(r, from, to)), 'team')).map(([t, r]) => ({t, en: sum(r, 'enrolments'), tg: sum(r, 'target')})).sort((x, y) => y.en / y.tg - x.en / x.tg);
  const chans = Object.entries(group(a.Ch, 'channel')).map(([c, r]) => { const sp = sum(r, 'spend'), en = sum(r, 'enrolments'), ld = sum(r, 'leads'); return {c, sp, ld, en, cpl: sp / ld, cac: sp / en, roas: sum(r, x => x.enrolments * x.value) / sp}; });
  const best = chans.reduce((b, x) => ok(x.roas) && (!b || x.roas > b.roas) ? x : b, null), hl = [];
  if (a.E.length) hl.push(`${n0(a.enrolled)} students enrolled, ${pct(a.enrolled / a.target, 0)} of target, ${pct(onl(a.E), 0)} of them online (ODL).`);
  if (teamS.length > 1) hl.push(`${teamS[0].t} leads sales at ${pct(teamS[0].en / teamS[0].tg, 0)} of target, while ${teamS.at(-1).t} is at ${pct(teamS.at(-1).en / teamS.at(-1).tg, 0)}.`);
  if (best) hl.push(`${best.c} returns the most per ringgit spent (${best.roas.toFixed(1)}x).`);
  $('#sub').textContent = `${lbl(from)} to ${lbl(to)}. Enrolment, sales team results and marketing channel returns in one view.`;
  $('#headline').textContent = hl.length ? `${lbl(from)} – ${lbl(to)}: ` + hl.join(' ') : 'No data matches the current date range and filters. Widen the range or clear the filters.';

  const eCh = eAll.filter(x => x.t >= Math.floor(from / 12) * 12 && x.t <= Math.floor(to / 12) * 12 + 11);  // whole calendar years touched by the range; only the range itself is in focus
  const inr = eCh.map(x => x.t >= from && x.t <= to), col = (c1, c2) => inr.map(v => v ? c1 : c2);
  mk('chIntake', {data: {labels: eCh.map(x => lbl(x.t)), datasets: [
    {type: 'bar', order: 1, label: 'Local', stack: 's', data: eCh.map(x => sum(x.r, 'enrolled') - sum(x.r, 'intl')), backgroundColor: col(C.teal, C.dim)},
    {type: 'bar', order: 1, label: 'International', stack: 's', data: eCh.map(x => sum(x.r, 'intl')), backgroundColor: col(C.mint, C.dim2)},
    {type: 'line', order: 0, label: 'Target', data: eCh.map(x => sum(x.r, 'target')), borderColor: C.saffron, backgroundColor: C.saffron, pointBorderColor: C.surface, pointBorderWidth: 1.5, borderWidth: 2.5, pointRadius: 4.5, pointHoverRadius: 6}]},
    options: bo(i => { const en = sum(eCh[i].r, 'enrolled'), tg = sum(eCh[i].r, 'target'); return `Total enrolled ${n0(en)} · ${pct(en / tg, 0)} of target`; },
      {scales: {x: {stacked: true, grid: {display: false}}, y: {stacked: true, grid: {color: C.grid}, beginAtZero: true}}})});
  const sm = sAll.filter(x => x.t >= from && x.t <= to);
  mk('chMonthly', {type: 'line', data: {labels: sm.map(x => lbl(x.t)), datasets: [
    {label: 'Enrolments', data: sm.map(x => sum(x.r, 'enrolments')), borderColor: C.teal, backgroundColor: rgba(C.teal, .12), fill: true, borderWidth: 2, pointRadius: 3, tension: .3},
    {label: 'Target', data: sm.map(x => sum(x.r, 'target')), borderColor: C.saffron, borderDash: [5, 4], borderWidth: 2, pointRadius: 0, tension: .3}]},
    options: bo(i => `${pct(sum(sm[i].r, 'enrolments') / sum(sm[i].r, 'target'), 0)} of target`)});
  const sel = t => !F.team || F.team === t;
  mk('chTeam', {type: 'bar', data: {labels: teamS.map(t => SHORT[t.t] || t.t), datasets: [
    {label: 'Enrolments', data: teamS.map(t => t.en), backgroundColor: teamS.map(t => sel(t.t) ? C.teal : C.dim)},
    {label: 'Target', data: teamS.map(t => t.tg), backgroundColor: teamS.map(t => sel(t.t) ? C.saffron : C.dim3)}]},
    options: bo(i => `${teamS[i].t}: ${pct(teamS[i].en / teamS[i].tg, 0)} of target`, {onClick: (e, els) => { if (els.length) { const t = teamS[els[0].index].t; drill({team: F.team === t ? '' : t, rep: ''}); } }})});
  const RC = D.repchan.filter(r => fS(r) && fC(r) && inR(r, from, to)), chAll = [...new Set([...D.channels, ...D.repchan, ...D.stages].map(r => r.channel))].sort();
  const byRep = Object.entries(group(RC, 'rep')).map(([n, r]) => ({n, team: r[0].team, r, tot: sum(r, 'enrolments')})).sort((x, y) => y.tot - x.tot);
  const chs = Object.entries(group(RC, 'channel')).map(([c, r]) => ({c, r, tot: sum(r, 'enrolments')})).sort((x, y) => y.tot - x.tot);
  $('#repChNote').textContent = RC.length ? `Enrolments by sales rep, split by the channel the lead came from, ${lbl(from)} to ${lbl(to)}. Hover a bar for each channel's count.` : 'No rep-by-channel data for these filters. The template sheet Sales_by_Channel provides it.';
  mk('chRepCh', {type: 'bar', data: {labels: byRep.map(x => x.n), datasets: chs.map(ch => ({label: ch.c, backgroundColor: PAL[chAll.indexOf(ch.c) % PAL.length], data: byRep.map(x => sum(x.r.filter(y => y.channel === ch.c), 'enrolments'))}))},
    options: bo(i => `${byRep[i].n} (${byRep[i].team}): ${n0(byRep[i].tot)} total`, {indexAxis: 'y', onClick: (e, els) => { if (els.length) drill({team: byRep[els[0].index].team, rep: byRep[els[0].index].n}); }, scales: {x: {stacked: true, grid: {color: C.grid}, beginAtZero: true}, y: {stacked: true, grid: {display: false}}}})});
  charts.chRepCh.options.plugins.tooltip.itemSort = (x, y) => val(y) - val(x);
  const top = chs.map(ch => { const rr = Object.entries(group(ch.r, 'rep')).map(([n, r]) => ({n, team: r[0].team, en: sum(r, 'enrolments')})).sort((x, y) => y.en - x.en); return {c: ch.c, rep: rr[0].n, team: rr[0].team, en: rr[0].en, sh: rr[0].en / ch.tot, ru: rr[1] ? `${rr[1].n} (${rr[1].en})` : '—'}; });
  tbl('#tTop', [{h: 'Channel', k: 'c'}, {h: 'Top rep', k: 'rep', f: r => `${r.rep}<small>${r.team}</small>`}, {h: 'Enrolments', k: 'en'}, {h: 'Share of channel', k: 'sh', f: r => pct(r.sh, 0)}], top, 'en');
  const lv = [...new Set(a.E.map(r => r.level))].sort((x, y) => lvi(x) - lvi(y)), lvR = lv.map(l => a.E.filter(r => r.level === l)), isOn = r => r.mode === ONLINE;
  mk('chLevel', {type: 'bar', data: {labels: lv, datasets: [
    {label: 'On-campus', data: lvR.map(r => sum(r.filter(x => !isOn(x)), 'enrolled')), backgroundColor: C.teal},
    {label: ONLINE, data: lvR.map(r => sum(r.filter(isOn), 'enrolled')), backgroundColor: C.saffron}]},
    options: bo(i => `Total ${n0(sum(lvR[i], 'enrolled'))} · ${pct(onl(lvR[i]), 0)} online (ODL)`, {indexAxis: 'y', scales: {x: {stacked: true, grid: {color: C.grid}, beginAtZero: true}, y: {stacked: true, grid: {display: false}}}})});
  const fc = Object.entries(group(a.E, 'faculty'));
  mk('chFaculty', {type: 'bar', data: {labels: fc.map(f => f[0]), datasets: [
    {label: 'Enrolled', data: fc.map(f => sum(f[1], 'enrolled')), backgroundColor: C.teal}, {label: 'Target', data: fc.map(f => sum(f[1], 'target')), backgroundColor: C.saffron}]},
    options: bo(i => `${pct(sum(fc[i][1], 'enrolled') / sum(fc[i][1], 'target'), 0)} of target`, {indexAxis: 'y', scales: {x: {grid: {color: C.grid}, beginAtZero: true}, y: {grid: {display: false}}}})});

  const fn = [['Leads', sum(a.S, 'leads')], ['Qualified', sum(a.S, 'qualified')], ['Applications', sum(a.S, 'applications')], ['Enrolments', a.sEn]];
  $('#funnelNote').textContent = `${lbl(from)} to ${lbl(to)}${F.team ? ', ' + F.team : ''}. Percentages show the step conversion.`;
  $('#funnel').innerHTML = fn[0][1] ? fn.map((s, i) => `<div><span>${s[0]}</span><span class="b" style="width:${Math.max(3, s[1] / fn[0][1] * 100)}%"></span><em>${n0(s[1])}${i ? ' · ' + pct(s[1] / fn[i - 1][1], 0) : ''}</em></div>`).join('') : '<p class="empty">No sales rows for these filters.</p>';

  const progs = Object.entries(group(a.E, 'programme')).map(([n, r]) => { const en = sum(r, 'enrolled'); return {_d: {programme: n}, n, fac: r[0].faculty, lvl: r[0].level, lv: lvi(r[0].level), ap: sum(r, 'applications'), en, on: onl(r) || 0, ach: en / sum(r, 'target'), o2e: en / sum(r, 'offers'), ip: sum(r, 'intl') / en, rv: sum(r, x => x.enrolled * x.fee)}; });
  PROGS = progs;
  tbl('#tProg', [{h: 'Programme', k: 'n', f: r => `${r.n}<small>${r.fac}</small>`}, {h: 'Level', k: 'lv', f: r => r.lvl}, {h: 'Enrolled', k: 'en', f: r => n0(r.en)}, {h: 'Online', k: 'on', f: r => r.on ? pct(r.on, 0) : '—'}, {h: 'Applications', k: 'ap', f: r => n0(r.ap)},
    {h: 'Target achievement', k: 'ach', f: r => bar(r.ach)}, {h: 'Offer to enrolment', k: 'o2e', f: r => pct(r.o2e, 0)}, {h: 'International', k: 'ip', f: r => pct(r.ip, 0)}, {h: 'Revenue', k: 'rv', f: r => rm(r.rv)}], progs, 'en'); progFilter();
  const reps = Object.entries(group(a.S, 'rep')).map(([n, r]) => ({_d: {team: r[0].team, rep: n}, n, team: r[0].team, en: sum(r, 'enrolments'), tg: sum(r, 'target'), ach: sum(r, 'enrolments') / sum(r, 'target'), cv: sum(r, 'enrolments') / sum(r, 'leads'), rs: sum(r, 'resp') / r.length, rv: sum(r, x => x.enrolments * x.value)}))
    .sort((x, y) => y.ach - x.ach).map((r, i) => ({...r, rank: i + 1}));
  tbl('#tRep', [{h: 'Rank', k: 'rank'}, {h: 'Rep', k: 'n'}, {h: 'Team', k: 'team'}, {h: 'Enrolments', k: 'en'}, {h: 'Target', k: 'tg'}, {h: 'Target achievement', k: 'ach', f: r => bar(r.ach)},
    {h: 'Lead to enrolment', k: 'cv', f: r => pct(r.cv)}, {h: 'Avg response (hrs)', k: 'rs', f: r => r.rs.toFixed(1)}, {h: 'Revenue', k: 'rv', f: r => rm(r.rv)}], reps, 'ach');
  tbl('#tChan', [{h: 'Channel', k: 'c'}, {h: 'Spend', k: 'sp', f: r => rm(r.sp)}, {h: 'Leads', k: 'ld', f: r => n0(r.ld)}, {h: 'Enrolments', k: 'en'}, {h: 'Cost per lead', k: 'cpl', f: r => 'RM ' + n0(r.cpl)},
    {h: 'Cost per enrolment', k: 'cac', f: r => 'RM ' + n0(r.cac)}, {h: 'ROAS', k: 'roas', f: r => `<span class="${r.roas >= 8 ? 'ok' : r.roas < 4 ? 'low' : 'mid'}">${r.roas.toFixed(1)}x</span>`}], chans, 'roas');
  renderRecos({a, p, hE, from, to, RC});
  renderPipeline({from, to});
}
function progFilter() {
  const q = ($('#progQ').value || '').trim().toLowerCase(), rows = PROGS.filter(r => !q || `${r.n} ${r.fac} ${r.lvl} ${r.on ? 'online odl' : 'on-campus'}`.toLowerCase().includes(q));
  $('#progN').textContent = q ? `${rows.length} of ${PROGS.length}` : PROGS.length; TB['#tProg'].rows = rows; drawT('#tProg');
}
$('#progQ').addEventListener('input', progFilter);
function render() { try { draw(); } catch (e) { console.error(e); say(`Could not draw the dashboard (${e.message}). Click Clear filters to reset.`, true); } }

/* ---------- date range and filter controls ---------- */
let bounds = {min: 0, max: 0};
function periods() {
  const {min, max} = bounds, y = Math.floor(max / 12), q = y * 12 + Math.floor((max % 12) / 3) * 3;
  const P = [['m3', 'Last 3 months', [max - 2, max]], ['m6', 'Last 6 months', [max - 5, max]], ['m12', 'Last 12 months', [max - 11, max]], ['ytd', 'Year to date', [y * 12, max]],
    ['lq', 'Last quarter', [q - 3, q - 1]], ['ly', 'Last year', [(y - 1) * 12, y * 12 - 1]]];
  for (let yy = y; yy >= Math.floor(min / 12); yy--) P.push(['y' + yy, `Calendar year ${yy}`, [yy * 12, yy * 12 + 11]]);
  P.push(['all', 'All time', [min, max]]); return P;
}
function setRange(a, b, key = 'custom') {
  a = Math.max(bounds.min, Math.min(a, bounds.max)); b = Math.max(a, Math.min(b, bounds.max));
  F.from = a; F.to = b; $('#from').value = a; $('#to').value = b; $('#period').value = key;
}
function setPeriod(key) { const p = periods().find(x => x[0] === key); p ? setRange(...p[2], key) : setRange(F.from, F.to); }
const FILTERS = ['faculty', 'level', 'mode', 'programme', 'team', 'rep', 'channel'];
const fill = (id, vals, name, order, keep) => { const cur = F[id], v = [...new Set(vals)].filter(Boolean).sort(order || undefined);
  $('#' + id).innerHTML = `<option value="">All ${name}</option>` + v.map(x => `<option>${x}</option>`).join(''); F[id] = keep && v.includes(cur) ? cur : ''; $('#' + id).value = F[id]; };
function refill(keep) {
  fill('programme', D.enrol.filter(r => (!F.faculty || r.faculty === F.faculty) && (!F.level || r.level === F.level) && (!F.mode || r.mode === F.mode)).map(r => r.programme), 'programmes', undefined, keep);
  fill('rep', D.sales.filter(r => !F.team || r.team === F.team).map(r => r.rep), 'reps', undefined, keep);
}
function drill(d, to) {
  const {stage, ...rest} = d; if (stage !== undefined) PSTAGE = stage;
  Object.assign(F, rest); ['faculty', 'level', 'mode', 'team', 'channel'].forEach(id => $('#' + id).value = F[id]); refill(true); render();
  const el = to && $(to); if (el) el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
}
function init() {
  const all = [...D.enrol, ...D.sales, ...D.channels, ...D.repchan].map(r => r.t), now = new Date().getFullYear() * 12 + new Date().getMonth();
  bounds = all.length ? {min: Math.min(...all), max: Math.max(...all)} : {min: now, max: now};
  const mo = []; for (let t = bounds.min; t <= bounds.max; t++) mo.push(`<option value="${t}">${lbl(t)}</option>`);
  $('#from').innerHTML = $('#to').innerHTML = mo.join('');
  $('#period').innerHTML = periods().map(p => `<option value="${p[0]}">${p[1]}</option>`).join('') + '<option value="custom">Custom range</option>';
  fill('faculty', D.enrol.map(r => r.faculty), 'faculties'); fill('level', D.enrol.map(r => r.level), 'levels', (x, y) => lvi(x) - lvi(y)); fill('mode', D.enrol.map(r => r.mode), 'study modes');
  fill('team', D.sales.map(r => r.team), 'teams'); fill('channel', D.channels.map(r => r.channel), 'channels'); refill(false);
  setPeriod('ytd'); render();
}
$('#period').onchange = e => { setPeriod(e.target.value); render(); };
$('#from').onchange = e => { const v = +e.target.value; setRange(v, Math.max(v, F.to)); render(); };
$('#to').onchange = e => { const v = +e.target.value; setRange(Math.min(F.from, v), v); render(); };
FILTERS.forEach(id => $('#' + id).onchange = e => { F[id] = e.target.value; refill(true); render(); });
$('#filterToggle').onclick = () => { const open = $('.filterbar').classList.toggle('open'); $('#filterToggle').setAttribute('aria-expanded', String(open)); $('#filterToggle').firstChild.nodeValue = open ? 'Done' : 'Filters'; };
$('#clear').onclick = () => { PSTAGE = -1; FILTERS.forEach(id => { F[id] = ''; $('#' + id).value = ''; }); refill(false); setPeriod('ytd'); render(); };
for (const id of ['#tProg', '#tRep', '#tChan', '#tTop', '#tPipeRep', '#tPipeDrop', '#tPipeLike']) {
  const sortBy = e => { const tr = e.target.closest('tr[data-d]'); if (tr && e.type === 'click') return drill(JSON.parse(decodeURIComponent(tr.dataset.d))); const th = e.target.closest('th[data-k]'); if (!th || (e.type === 'keydown' && e.key !== 'Enter')) return; const s = TB[id]; s.d = s.k === th.dataset.k ? -s.d : -1; s.k = th.dataset.k; drawT(id); };
  $(id).addEventListener('click', sortBy); $(id).addEventListener('keydown', sortBy);
}

/* ---------- file upload (parsed in the browser, nothing is sent to a server) ---------- */
const KL = {enrol: 'enrolment', sales: 'sales', channels: 'marketing channel', repchan: 'rep-by-channel', stages: 'pipeline stage', drops: 'drop reason', likes: 'liked factor'};
const tIndex = v => { const s = norm(v), i = TRANS.findIndex(t => norm(t) === s); return i >= 0 ? i : STAGES.findIndex(x => norm(x) === norm(String(v).split(/\u2192|->|>|\bto\b/i)[0])); };
const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const SPEC = {
  enrol: {key: ['programme', 'program', 'course'], req: ['when', 'programme', 'enrolled'], cols: {when: ['intake', 'intakemonth', 'month', 'date', 'period'], programme: ['programme', 'program', 'course'], enrolled: ['enrolled', 'enrolments', 'enrollments', 'students'],
    applications: ['applications', 'applicants'], offers: ['offers'], target: ['target', 'enrolmenttarget'], faculty: ['faculty', 'school'], level: ['level'], mode: ['studymode', 'mode', 'delivery', 'modeofstudy'], intl: ['international', 'intl'], fee: ['firstyearfeerm', 'fee', 'feerm', 'tuitionfee']}},
  sales: {key: ['rep', 'salesrep', 'consultant'], req: ['when', 'rep', 'enrolments'], cols: {when: ['month', 'date', 'period'], team: ['team', 'group'], rep: ['rep', 'salesrep', 'consultant'], leads: ['leads', 'leadsassigned'], qualified: ['qualifiedleads', 'qualified'],
    applications: ['applications'], enrolments: ['enrolments', 'enrollments', 'enrolled', 'won'], target: ['targetenrolments', 'target'], meetings: ['meetings', 'calls'], resp: ['avgresponsehrs', 'avgresponsehours', 'responsehrs'], value: ['avgprogrammevaluerm', 'avgprogrammevalue', 'dealvalue']}},
  repchan: {key: ['rep'], req: ['when', 'rep', 'channel', 'enrolments'], cols: {when: ['month', 'date', 'period'], team: ['team', 'group'], rep: ['rep', 'salesrep', 'consultant'], channel: ['channel', 'source'], leads: ['leads'], applications: ['applications'], enrolments: ['enrolments', 'enrollments', 'enrolled']}},
  stages: {key: ['contacted'], req: ['when', 'rep', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], cols: {when: ['month', 'date', 'period'], team: ['team', 'group'], rep: ['rep', 'salesrep', 'consultant'], s0: ['leads', 'newleads'], s1: ['contacted'], s2: ['qualified', 'qualifiedleads'],
    s3: ['counselling', 'counselling', 'counseling', 'meeting'], s4: ['campusvisit', 'visit', 'campusvisitopenday'], s5: ['applied', 'applications'], s6: ['offer', 'offers', 'offered'], s7: ['enrolled', 'enrolments', 'enrollments']}},
  drops: {key: ['reason', 'droppedreason', 'lostreason'], req: ['when', 'rep', 'stage', 'reason'], cols: {when: ['month', 'date', 'period'], team: ['team', 'group'], rep: ['rep', 'salesrep', 'consultant'], stage: ['stagelostat', 'stage', 'transition'], reason: ['reason', 'droppedreason', 'lostreason'], n: ['prospectslost', 'count', 'lost', 'n']}},
  likes: {key: ['factor', 'whattheylike'], req: ['when', 'rep', 'factor'], cols: {when: ['month', 'date', 'period'], team: ['team', 'group'], rep: ['rep', 'salesrep', 'consultant'], factor: ['factor', 'whattheylike'], ne: ['mentionsenrolled', 'enrolled'], nd: ['mentionsdropped', 'dropped']}},
  channels: {key: ['channel'], req: ['when', 'channel', 'spend', 'enrolments'], cols: {when: ['month', 'date', 'period'], channel: ['channel', 'source'], spend: ['spendrm', 'spend', 'cost'], impressions: ['impressions'], clicks: ['clicks'], leads: ['leads'],
    applications: ['applications'], enrolments: ['enrolments', 'enrollments', 'enrolled'], value: ['avgprogrammevaluerm', 'avgprogrammevalue', 'dealvalue']}}};
function parseT(v) {
  if (v == null || v === '') return NaN;
  if (v instanceof Date) { const d = new Date(v.getTime() + 432e5); return d.getFullYear() * 12 + d.getMonth(); }
  if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  const s = String(v).trim(); let m = s.match(/^(\d{4})[-\/](\d{1,2})/); if (m) return +m[1] * 12 + +m[2] - 1;
  m = s.match(/^([A-Za-z]{3})[a-z]*[\s\-']*(\d{2,4})$/); if (m && MON.includes(m[1].toLowerCase())) return (+m[2] < 100 ? 2000 + +m[2] : +m[2]) * 12 + MON.indexOf(m[1].toLowerCase());
  m = s.match(/^(\d{1,2})[\/-](\d{4})$/); if (m) return +m[2] * 12 + +m[1] - 1;
  const d = new Date(s); return isNaN(d) ? NaN : d.getFullYear() * 12 + d.getMonth();
}
function ingest(rows, src, got, errs, quiet) {
  if (!rows.length) return;
  const heads = Object.keys(rows[0]), has = al => heads.some(h => al.includes(norm(h)));
  const kind = has(SPEC.drops.key) ? 'drops' : has(SPEC.likes.key) ? 'likes' : has(SPEC.stages.key) ? 'stages' : has(SPEC.sales.key) && has(SPEC.channels.key) ? 'repchan' : ['enrol', 'sales', 'channels'].find(k => has(SPEC[k].key));
  if (!kind) { if (!quiet) errs.push(`${src}: columns not recognised. Use the headers in the template workbook.`); return; }
  const {cols, req} = SPEC[kind], map = {};
  for (const [k, al] of Object.entries(cols)) map[k] = heads.find(h => al.includes(norm(h)));
  const miss = req.filter(k => !map[k]); if (miss.length) { errs.push(`${src}: missing column(s) for ${KL[kind]} data: ${miss.map(k => cols[k][0]).join(', ')}.`); return; }
  let bad = 0; const out = [];
  for (const r of rows) {
    const t = parseT(r[map.when]); if (!ok(t) || r[map[req[1]]] == null) { bad++; continue; }
    const o = {t, year: Math.floor(t / 12), m: t % 12 + 1};
    for (const k of Object.keys(cols)) if (k !== 'when') o[k] = ['programme', 'faculty', 'level', 'mode', 'team', 'rep', 'channel', 'stage', 'reason', 'factor'].includes(k) ? String(r[map[k]] ?? '').trim() : (+r[map[k]] || 0);
    if (kind === 'enrol') { o.faculty ||= 'All programmes'; o.level ||= 'Programme'; o.mode = /online|odl|distance|remote/i.test(o.mode) ? ONLINE : 'On-campus'; }
    if (kind === 'sales' || kind === 'stages' || kind === 'drops' || kind === 'likes') o.team ||= 'All reps';
    if (kind === 'drops') { o.ti = tIndex(o.stage); if (o.ti < 0) { bad++; continue; } }
    out.push(o);
  }
  got[kind] = out; errs.push(`${src}: loaded ${out.length} ${KL[kind]} rows${bad ? `, skipped ${bad} with no valid date` : ''}.`);
}
async function loadFiles(files) {
  const got = {}, msgs = [], bad = [];
  for (const f of files) {
    try {
      const wb = XLSX.read(await f.arrayBuffer(), {type: 'array', cellDates: true}), multi = wb.SheetNames.length > 1;
      for (const n of wb.SheetNames) ingest(XLSX.utils.sheet_to_json(wb.Sheets[n], {defval: null, raw: true}), multi ? `${f.name} / ${n}` : f.name, got, msgs, multi);
    } catch (e) { bad.push(`${f.name}: could not be read (${e.message}).`); }
  }
  const errs = msgs.filter(m => !/loaded \d+/.test(m)).concat(bad);
  if (!Object.keys(got).length) return say(errs.join(' ') || 'No usable rows found.', true);
  D = prep({enrol: [], sales: [], channels: [], repchan: [], stages: [], drops: [], likes: [], ...got}); usingDemo = false; saveData(D); init();
  $('#badge').textContent = 'Your uploaded data'; $('#foot').textContent = FOOT_UP; $('#reset').hidden = false; $('#settings').hidden = true; $('#settingsBtn').setAttribute('aria-expanded', 'false');
  say(msgs.concat(bad).join(' ') + (Object.keys(got).length < 7 ? ' Sections without uploaded data stay empty.' : ''), errs.length > 0);
}
function say(t, bad) { const s = $('#status'); s.textContent = t; s.className = 'status' + (bad ? ' bad' : ''); }
$('#up').onclick = () => $('#file').click();
$('#file').onchange = e => loadFiles([...e.target.files]).then(() => { e.target.value = ''; });
$('#reset').onclick = () => { clearSaved(); D = prep(DEMO); usingDemo = true; init(); $('#badge').textContent = 'Synthetic demo data'; $('#foot').textContent = FOOT_DEMO; $('#reset').hidden = true; say('Showing the built-in demo data.'); };
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); loadFiles([...e.dataTransfer.files]); });
const FOOT_DEMO = $('#foot').textContent, FOOT_UP = 'Showing data from your uploaded files. Download the template from Settings to see the expected layout.';
async function boot() {
  setupSettings(render);
  const saved = await loadSaved();
  if (saved && DKEYS.some(k => (saved[k] || []).length)) { D = prep(saved); usingDemo = false; $('#badge').textContent = 'Your uploaded data (saved in this browser)'; $('#foot').textContent = FOOT_UP; $('#reset').hidden = false; }
  init();
}
