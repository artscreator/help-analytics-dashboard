/* Shared helpers: data, colours, themes, sign-in state and browser storage. Loaded by every page. */
const DEMO = window.DATA || {}, $ = s => document.querySelector(s);
const sum = (a, k) => a.reduce((s, r) => s + (typeof k === 'function' ? k(r) : r[k]), 0);
const ok = v => typeof v === 'number' && isFinite(v);
const n0 = v => ok(v) ? Math.round(v).toLocaleString('en-MY') : '—';
const pct = (v, d = 1) => ok(v) ? (v * 100).toFixed(d) + '%' : '—';
const rm = v => !ok(v) ? '—' : v >= 1e6 ? 'RM ' + (v / 1e6).toFixed(1) + 'M' : 'RM ' + n0(v);
const cls = v => v >= 1 ? 'ok' : v >= .85 ? 'mid' : 'low';
const MON = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const lbl = t => new Date(Math.floor(t / 12), t % 12, 1).toLocaleString('en', {month: 'short', year: 'numeric'});
const ymv = t => `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`;
const tv = s => { const [y, m] = s.split('-'); return +y * 12 + +m - 1; };
let C = {}, PAL = [];
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const rgba = (h, al) => { const n = parseInt(h.replace('#', ''), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${al})`; };
function readColors() {  // chart colours come from the active theme's CSS variables
  C = {teal: cssv('--teal'), mint: cssv('--mint'), saffron: cssv('--saffron'), slate: cssv('--slate'), coral: cssv('--coral'), grid: cssv('--grid'), dim: cssv('--dim'), dim2: cssv('--dim2'), dim3: cssv('--dim3'), surface: cssv('--surface')};
  PAL = Array.from({length: 10}, (_, k) => cssv('--p' + (k + 1))); Chart.defaults.color = C.slate; tooltipTheme(); }
readColors();
const SHORT = {'Schools & Pre-U Outreach': 'Schools & Pre-U', 'Digital Acquisition': 'Digital', 'International Recruitment': 'International', 'Postgraduate & Corporate': 'Postgrad & Corp'};
Chart.defaults.font.family = '"Instrument Sans", system-ui, sans-serif';
Chart.defaults.color = C.slate;
Object.assign(Chart.defaults.interaction, {mode: 'index', intersect: false});
Object.assign(Chart.defaults.plugins.tooltip, {enabled: true, padding: 10, cornerRadius: 8, boxPadding: 4, caretPadding: 8});
// A hovered bar, point or slice keeps its own colour (Chart.js otherwise brightens it, which can look like a different series)
Chart.defaults.hoverBackgroundColor = (ctx, o) => o.backgroundColor; Chart.defaults.hoverBorderColor = (ctx, o) => o.borderColor; Object.assign(Chart.defaults.elements.bar, {hoverBorderColor: () => cssv('--ink'), hoverBorderWidth: 2});
function tooltipTheme() {  // tooltip colours follow the active theme
  const dark = cssv('--cs') !== 'light';
  Object.assign(Chart.defaults.plugins.tooltip, {backgroundColor: cssv('--hdr'), titleColor: cssv('--hdr-text'), bodyColor: cssv('--hdr-text2'), footerColor: dark ? cssv('--saffron') : cssv('--teal'), borderColor: cssv('--hdr-line'), borderWidth: 1});
}
Object.assign(Chart.defaults.elements.point, {hitRadius: 14, hoverRadius: 5});
const tip = (label, footer) => ({tooltip: {callbacks: {label: c => ` ${c.dataset.label}: ${n0(c.parsed.y)}`, footer}}, legend: {position: 'bottom', labels: {boxWidth: 12, usePointStyle: true}}});
Chart.defaults.interaction = {mode: 'index', intersect: false};
Chart.defaults.elements.point.hitRadius = 14; Chart.defaults.elements.point.hoverRadius = 5;
const ONLINE = 'Online (ODL)';
const LEVELS = ['Pre-University', 'Pre-U', 'Foundation', 'Certificate', 'Diploma', 'Degree', "Master's Degree", 'Doctorate', 'Professional'];
const lvi = l => { const i = LEVELS.indexOf(l); return i < 0 ? 99 : i; };
if (matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false; else Chart.defaults.animation.duration = 350;

const STAGES = ['Leads', 'Contacted', 'Qualified', 'Counselling', 'Campus visit', 'Applied', 'Offer', 'Enrolled'], TRANS = STAGES.slice(0, -1).map((s, i) => `${s} \u2192 ${STAGES[i + 1]}`);
let PSTAGE = -1;  // selected stage transition for the drop-reason views (-1 = all)
function expandPipe(d) {  // demo data ships in a compact form; expand it into row objects
  const p = d.pipe; if (!p) return;
  const {months, reps, reasons, factors} = p.dims, base = a => { const [y, mo] = months[a[0]].split('-'); return {year: +y, m: +mo, rep: reps[a[1]][0], team: reps[a[1]][1]}; };
  d.stages = p.stages.map(a => { const o = base(a); a.slice(2).forEach((v, i) => o['s' + i] = v); return o; });
  d.drops = p.drops.map(a => ({...base(a), ti: a[2], stage: TRANS[a[2]], reason: reasons[a[3]], n: a[4]}));
  d.likes = p.likes.map(a => ({...base(a), factor: factors[a[2]], ne: a[3], nd: a[4]}));
  delete d.pipe;
}
expandPipe(DEMO);
const prep = d => { for (const k of ['enrol', 'sales', 'channels', 'repchan', 'stages', 'drops', 'likes']) (d[k] ||= []).forEach(r => r.t = r.year * 12 + r.m - 1); return d; };
const group = (rows, key) => rows.reduce((m, r) => ((m[r[key]] ||= []).push(r), m), {});
const byT = rows => Object.entries(group(rows, 't')).map(([t, r]) => ({t: +t, r})).sort((a, b) => a.t - b.t);

const inR = (r, a, b) => r.t >= a && r.t <= b;

/* ---------- browser storage (uploaded data stays in this browser, one copy per signed-in user) ---------- */
const idb = () => new Promise((res, rej) => { const q = indexedDB.open('hu-dashboard', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
async function kvGet(k) { try { const db = await idb(); return await new Promise((res, rej) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } catch (e) { return undefined; } }
async function kvSet(k, v) { try { const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); v === undefined ? tx.objectStore('kv').delete(k) : tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {} }
const DKEYS = ['enrol', 'sales', 'channels', 'repchan', 'stages', 'drops', 'likes'], dataKey = () => 'data:local';
const saveData = d => kvSet(dataKey(), Object.fromEntries(DKEYS.map(k => [k, d[k] || []]))), loadSaved = () => kvGet(dataKey()), clearSaved = () => kvSet(dataKey());

const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// This is a normal website, not an installable app: suppress the browser's install prompt
addEventListener('beforeinstallprompt', e => e.preventDefault());

/* ---------- settings menu: themes (the data buttons exist on the main page only) ---------- */
const THEMES = [['', 'Teal Ink', ['#14262E', '#167C73', '#E8A33D']], ['light', 'Light Executive', ['#FFFFFF', '#2F5FD0', '#F2A63B']], ['midnight', 'Midnight', ['#0A1116', '#3CC6B5', '#F2B047']],
  ['ocean', 'Ocean Blue', ['#0B2447', '#1F6FEB', '#F5B73A']], ['plum', 'Plum & Rose', ['#2B1B3D', '#7B3FA0', '#F08A5D']]];
function setupSettings(rerender) {
  const sb = $('#settingsBtn'), sp = $('#settings'); if (!sb || !sp) return;
  const draw = () => { const cur = document.documentElement.dataset.theme || ''; $('#themes').innerHTML = THEMES.map(t => `<button role="radio" aria-checked="${t[0] === cur}" data-t="${t[0]}"><span class="sw">${t[2].map(x => `<i style="background:${x}"></i>`).join('')}</span>${escH(t[1])}</button>`).join(''); };
  $('#themes').addEventListener('click', e => {
    const b = e.target.closest('button[data-t]'); if (!b) return;
    document.documentElement.dataset.theme = b.dataset.t; try { localStorage.setItem(window.THEME_KEY || 'hu-theme', b.dataset.t); } catch (err) {}
    readColors(); draw(); rerender && rerender();
  });
  const close = () => { sp.hidden = true; sb.setAttribute('aria-expanded', 'false'); };
  sb.addEventListener('click', e => { e.stopPropagation(); sp.hidden = !sp.hidden; sb.setAttribute('aria-expanded', String(!sp.hidden)); });
  document.addEventListener('click', e => { const p = e.composedPath(); if (!sp.hidden && !p.includes(sp) && !p.includes(sb)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sp.hidden) { close(); sb.focus(); } });
  draw();
}
