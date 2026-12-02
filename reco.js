/* Rule-based recommendation engine. It reads only the rows selected by the current date range and filters,
   so every suggestion updates with the dashboard. Impact figures are indicative estimates, not forecasts. */
const isOnl = r => r.mode === ONLINE;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const joinN = l => l.length < 3 ? l.join(' and ') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const STAGE_ACT = ['Contact every new lead within the hour with a call, WhatsApp and email cadence (three attempts in 48 hours).', 'Use a standard qualification checklist (programme fit, budget, intake, entry requirements) on the first call.',
  'Book the counselling session during the qualification call and send a calendar invite and a reminder.', 'Offer a campus visit, virtual tour or webinar, and invite parents to the session.',
  'Help the prospect complete the application during the session and share fee-plan and scholarship details before the deadline.', 'Check documents early with a checklist and keep a weekly list of incomplete applications to chase.',
  'Call every offer-holder within 48 hours, confirm scholarship or payment-plan options, and give visa and accommodation guidance.'];
const REASON_ACT = [[/fee|afford/i, 'Bring fees and payment plans into the conversation earlier: share instalment options and scholarship eligibility before the application stage, and compare total cost with alternatives.'],
  [/competitor/i, 'Prepare competitor comparison sheets (fees, pathways, outcomes) and train reps to ask which other universities the prospect is considering.'], [/unreach|no response/i, 'Use a multi-channel contact cadence (call, WhatsApp, email) at different times of day and retire dead numbers quickly.'],
  [/slow|lost interest/i, 'Set a first-response target under 4 hours with CRM alerts and a daily list of untouched leads.'], [/entry|requirement/i, 'Screen eligibility on the first call and redirect to a suitable pathway (Foundation, Diploma or a bridging programme).'],
  [/wrong programme|changed mind/i, 'Add a short programme-fit conversation to the first call and show alternative programmes.'], [/later intake|timing/i, 'Offer deferral to the next intake and keep these prospects in a nurture journey with a reminder before it opens.'],
  [/location|relocation/i, 'Promote ODL and hybrid options, and share accommodation and transport information early.'], [/scholarship|aid/i, 'Publish scholarship criteria up front and pre-assess eligibility so prospects know their options before the offer.'],
  [/visa|immigration/i, 'Start visa support at application stage with a document checklist and a named contact.'], [/accredit|recogni/i, 'Share accreditation and recognition proof (certificates, employer recognition) in the first counselling session.'],
  [/family|personal/i, 'Involve parents or family early with a dedicated information session, and keep offer deadlines flexible where possible.'], [/document/i, 'Give a document checklist at application and chase missing items weekly.']];
const reasonAct = x => (REASON_ACT.find(([re]) => re.test(x)) || [0, 'Review these cases with the team and address the objection earlier in the conversation.'])[1];
const HIGHER = ["Master's Degree", 'Doctorate', 'Professional', 'Certificate'];
const CH_TIP = [['AI Search', 'Publish clear programme, fee and entry-requirement pages that AI assistants can cite, and track AI referral traffic separately.'],
  ['Organic', 'Invest in SEO content and programme pages for non-Google search engines; the low cost per enrolment makes this the best place for extra effort.'],
  ['Email', 'Expand CRM nurture journeys for new leads and offer-holders.'], ['RedNote', 'Add creator partnerships and student testimonial content aimed at international applicants.'],
  ['Agent', 'Recruit and incentivise more high-quality agents, and review agent quality quarterly.']];
const STEPS = {q: ['lead qualification rate', 'Tighten lead scoring and qualification so reps spend time on better leads, and review the lead sources feeding this team.'],
  ap: ['qualified-to-application rate', 'Speed up follow-up after qualification: book campus visits or counselling sessions sooner and send application reminders.'],
  en: ['application-to-enrolment rate', 'Improve closing: offer-holder events, scholarship or instalment options, and a 48-hour follow-up rule on open applications.']};

function buildRecos(x) {
  const {a, p, hE, from, to, RC} = x, R = [], one = !!F.programme, minT = one ? 1 : 8;
  const add = (area, pri, title, finding, action, impact, drill, w = 0, chs) => R.push({area, pri, title, finding, action, impact, drill: drill || {}, w, chs});

  /* ---------- enrolment and programmes ---------- */
  if (a.E.length) {
    const ach = a.enrolled / a.target, gap = a.target - a.enrolled, fee = a.rev / (a.enrolled || 1);
    if (ach < .97) add('Enrolment', ach < .9 ? 1 : 2, `Enrolment is ${pct(ach, 0)} of target`, `${n0(a.enrolled)} students enrolled against a target of ${n0(a.target)}: ${n0(gap)} short, about ${rm(gap * fee)} of first-year tuition.`,
      'Start with the programmes and levels with the biggest gaps below, and check whether the target for the weakest intake was realistic.', `Closing half the gap is about +${n0(gap / 2)} students (${rm(gap / 2 * fee)})`, {}, gap * fee);
    if (hE && a.enrolled < p.enrolled * .97) add('Enrolment', 1, `Enrolment is down ${pct(1 - a.enrolled / p.enrolled, 0)} on last year`, `${n0(a.enrolled)} students versus ${n0(p.enrolled)} in the same period last year.`,
      'Find which levels and programmes drove the fall in the table below, then compare applications and offers to see whether demand or offer conversion changed.', null, {}, (p.enrolled - a.enrolled) * fee);
    const lv = Object.entries(group(a.E, 'level')).map(([l, r]) => ({l, en: sum(r, 'enrolled'), tg: sum(r, 'target')})).filter(y => y.tg >= 20).map(y => ({...y, ach: y.en / y.tg})).sort((m, n) => m.ach - n.ach);
    if (!F.level && !one && lv.length > 1 && lv[0].ach < .92) add('Enrolment', 2, `${lv[0].l} is the weakest level (${pct(lv[0].ach, 0)} of target)`, `${lv[0].l} enrolled ${n0(lv[0].en)} against ${n0(lv[0].tg)}. The strongest level is ${lv.at(-1).l} at ${pct(lv.at(-1).ach, 0)}.`,
      `Review the ${lv[0].l} pipeline end to end: entry requirements, pricing against competitors, and where applicants drop out.`, `Gap of ${n0(lv[0].tg - lv[0].en)} students`, {level: lv[0].l}, (lv[0].tg - lv[0].en) * fee);
    const ip = sum(a.E, 'intl') / (a.enrolled || 1), ipp = hE ? sum(p.E, 'intl') / (p.enrolled || 1) : NaN;
    if (hE && ok(ipp) && ip < ipp - .02) add('Enrolment', 2, `International share is down ${((ipp - ip) * 100).toFixed(1)} points`, `International students are ${pct(ip, 0)} of enrolment, against ${pct(ipp, 0)} last year.`,
      'Put more effort into the international-facing channels (agents and RedNote) and review scholarships and visa support for international applicants.', null, {}, 1e5);

    const tot = {o2e: a.enrolled / a.offers, offr: a.offers / sum(a.E, 'applications')};
    const progs = Object.entries(group(a.E, 'programme')).map(([n, r]) => { const en = sum(r, 'enrolled'), tg = sum(r, 'target'), of = sum(r, 'offers'), ap = sum(r, 'applications');
      return {n, r, en, tg, ach: en / tg, o2e: en / of, offr: of / ap, gap: tg - en, fee: sum(r, y => y.enrolled * y.fee) / (en || 1), lvl: r[0].level, on: onl(r) || 0}; });
    progs.filter(y => y.tg >= minT && y.ach < (one ? .97 : .9)).sort((m, n) => n.gap * n.fee - m.gap * m.fee).slice(0, one ? 1 : 3).forEach(y => {
      const act = y.o2e < tot.o2e - .03 ? 'Offers are not converting: call every offer-holder within 48 hours, run an offer-holder open day, and test a scholarship or instalment plan for this programme.'
        : y.offr < tot.offr - .05 ? 'Too few applicants are receiving offers: review entry requirements, interview capacity and document turnaround for this programme.'
        : 'Demand is the bottleneck: run programme-specific campaigns (school visits, webinars, a dedicated landing page) and review which channels feed it.';
      add('Programmes', y.ach < .8 ? 1 : 2, `${y.n} is at ${pct(y.ach, 0)} of target`, `${y.gap} students short (about ${rm(y.gap * y.fee)} of first-year tuition). Offer-to-enrolment is ${pct(y.o2e, 0)} against ${pct(tot.o2e, 0)} overall.`,
        act, `Closing half the gap is about +${Math.max(1, Math.round(y.gap / 2))} students (${rm(y.gap / 2 * y.fee)})`, {programme: y.n}, y.gap * y.fee);
    });
    progs.filter(y => y.tg >= minT && y.ach >= 1.1).sort((m, n) => n.en - m.en).slice(0, 2).forEach(y =>
      add('Programmes', 3, `${y.n} is ahead of target (${pct(y.ach, 0)})`, `${y.en} students enrolled against a target of ${y.tg}.`,
        `Protect the momentum: confirm teaching capacity for the next intake, give it more marketing weight, ${!y.on && HIGHER.includes(y.lvl) ? 'and test an ODL (online) version to widen reach.' : 'and use it as a feeder into related higher-level programmes.'}`,
        `Each 10 extra students is about ${rm(10 * y.fee)} of first-year tuition`, {programme: y.n}, 10 * y.fee));
    const on = a.E.filter(isOnl), off = a.E.filter(r => !isOnl(r));
    if (on.length && off.length && !F.mode && !one) {
      const oa = sum(on, 'enrolled') / sum(on, 'target'), fa = sum(off, 'enrolled') / sum(off, 'target'), cand = progs.filter(y => !y.on && y.ach >= 1 && HIGHER.includes(y.lvl)).slice(0, 3).map(y => y.n);
      if (oa > fa + .03) add('Programmes', 3, `ODL (online) is outperforming on-campus (${pct(oa, 0)} vs ${pct(fa, 0)} of target)`, `Online (ODL) programmes enrolled ${n0(sum(on, 'enrolled'))} students, ${pct(onl(a.E), 1)} of the total.`,
        `Extend ODL to more programmes${cand.length ? ', starting with ' + joinN(cand) + ', which are on target without an online option' : ''}.`, null, {mode: ONLINE}, 2e5);
      else if (oa < fa - .05) add('Programmes', 2, `ODL (online) is behind on-campus (${pct(oa, 0)} vs ${pct(fa, 0)} of target)`, `Online programmes are below target while on-campus programmes are not.`,
        'Review ODL marketing, learner support and pricing; online applicants may need more reassurance about recognition and support.', null, {mode: ONLINE}, 2e5);
    }
  }

  /* ---------- sales team and reps ---------- */
  if (a.S.length) {
    const reps = Object.entries(group(a.S, 'rep')).map(([n, r]) => { const en = sum(r, 'enrolments'), tg = sum(r, 'target'), ld = sum(r, 'leads');
      return {n, r, team: r[0].team, en, tg, ld, ach: en / tg, cv: en / ld, rs: sum(r, 'resp') / r.length, gap: tg - en, val: sum(r, y => y.enrolments * y.value) / (en || 1)}; });
    const tcv = a.sEn / sum(a.S, 'leads'), ars = sum(reps, 'rs') / reps.length, ald = sum(reps, 'ld') / reps.length;
    reps.filter(y => y.tg >= 10 && y.ach < .85).sort((m, n) => n.gap * n.val - m.gap * m.val).slice(0, F.rep ? 1 : 3).forEach(y => {
      const why = y.cv < tcv * .92 ? 'conv' : y.rs > ars * 1.15 ? 'resp' : y.ld < ald * .85 ? 'vol' : '';
      const act = {conv: 'Coach on conversion: shadow calls with a top converter, review the follow-up script and the qualification steps.', resp: 'Fix response time: set a same-day (under 4 hours) first-contact rule with CRM alerts.',
        vol: 'Lead volume is low: rebalance lead allocation or give this rep more of the channels that convert best.', '': 'Set a weekly pipeline review and agree a recovery plan with the team lead.'}[why];
      const up = Math.round(y.ld * (tcv - y.cv));
      add('Sales', y.ach < .7 ? 1 : 2, `${y.n} is at ${pct(y.ach, 0)} of target`, `${y.team}. ${y.gap} enrolments short. Lead-to-enrolment is ${pct(y.cv)} against ${pct(tcv)} for the selection; average first response is ${y.rs.toFixed(1)} hours.`,
        act, why === 'conv' && up > 0 ? `Matching the average conversion is about +${up} enrolments (${rm(up * y.val)})` : `Gap of ${y.gap} enrolments (${rm(y.gap * y.val)})`, {team: y.team, rep: y.n}, y.gap * y.val);
    });
    if (!F.rep || reps.length === 1) reps.filter(y => y.ach >= 1.15 && y.tg >= 10).sort((m, n) => n.ach - m.ach).slice(0, 2).forEach(y => {
      const best = Object.entries(group(RC.filter(z => z.rep === y.n), 'channel')).map(([c, r]) => [c, sum(r, 'enrolments')]).sort((m, n) => n[1] - m[1])[0];
      add('Sales', 3, `${y.n} is ahead of target (${pct(y.ach, 0)})`, `${y.en} enrolments against a target of ${y.tg}${best ? `; the largest share comes from ${best[0]} (${best[1]})` : ''}.`,
        `Use as a peer coach: record the call approach and pair with lagging reps${best ? `, and route more ${best[0]} leads their way` : ''}.`, null, {team: y.team, rep: y.n}, y.en * y.val * .1);
    });
    if (reps.length >= 4) {
      const med = [...reps].sort((m, n) => m.rs - n.rs)[Math.floor(reps.length / 2)].rs, fast = reps.filter(y => y.rs <= med), slow = reps.filter(y => y.rs > med);
      const fc = sum(fast, 'en') / sum(fast, 'ld'), sc = sum(slow, 'en') / sum(slow, 'ld'), up = Math.round(sum(slow, 'ld') * (fc - sc));
      if (fast.length >= 2 && slow.length >= 2 && fc > sc * 1.03 && up >= 3) add('Sales', 2, 'Faster responders convert more leads', `Reps responding in about ${(sum(fast, 'rs') / fast.length).toFixed(1)} hours convert ${pct(fc)} of leads, against ${pct(sc)} for reps at about ${(sum(slow, 'rs') / slow.length).toFixed(1)} hours.`,
        `Adopt a first-response target of under ${Math.max(1, Math.round(med))} hours, with CRM alerts and a daily list of untouched leads.`, `If slower reps matched the faster group: about +${up} enrolments`, {}, up * 14000);
    }
    const allS = D.sales.filter(r => inR(r, from, to)), tm = Object.entries(group(allS, 'team')).map(([t, r]) => { const ld = sum(r, 'leads'), q = sum(r, 'qualified'), ap = sum(r, 'applications'); return {t, q: q / ld, ap: ap / q, en: sum(r, 'enrolments') / ap}; });
    if (tm.length > 1 && !F.rep) Object.keys(STEPS).map(k => { const b = tm.reduce((m, n) => n[k] > m[k] ? n : m), w = tm.reduce((m, n) => n[k] < m[k] ? n : m); return {k, b, w, g: 1 - w[k] / b[k]}; })
      .filter(y => y.g > .1 && (!F.team || y.w.t === F.team)).sort((m, n) => n.g - m.g).slice(0, 2).forEach(y =>
        add('Sales', 2, `${y.w.t}: weakest ${STEPS[y.k][0]}`, `${pct(y.w[y.k], 0)} against ${pct(y.b[y.k], 0)} for ${y.b.t}.`, STEPS[y.k][1], `Matching ${y.b.t} on this step lifts enrolments by roughly ${pct(y.b[y.k] / y.w[y.k] - 1, 0)} for this team`, {team: y.w.t}, 5e4));
  }

  /* ---------- rep by channel routing ---------- */
  const RCall = D.repchan.filter(r => inR(r, from, to) && fC(r) && (!F.team || r.team === F.team)), byCh = group(RCall, 'channel'), cv = rows => sum(rows, 'enrolments') / sum(rows, 'leads');
  if (F.rep) {
    const prof = Object.entries(group(RCall.filter(r => r.rep === F.rep), 'channel')).map(([c, r]) => ({c, cv: cv(r), avg: cv(byCh[c]), ld: sum(r, 'leads')})).filter(y => y.ld >= 25).map(y => ({...y, rel: y.cv / y.avg})).sort((m, n) => n.rel - m.rel);
    if (prof.length > 1) add('Sales', 2, `${F.rep}: strongest and weakest channels`, `Strongest in ${prof[0].c} (${pct(prof[0].cv)} lead-to-enrolment vs ${pct(prof[0].avg)} channel average); weakest in ${prof.at(-1).c} (${pct(prof.at(-1).cv)} vs ${pct(prof.at(-1).avg)}).`,
      `Route more ${prof[0].c} leads to ${F.rep}, and coach on ${prof.at(-1).c} with a top converter's approach.`, null, {}, 3e4);
  } else Object.entries(byCh).map(([c, r]) => { const reps = Object.entries(group(r, 'rep')).map(([n, z]) => ({n, ld: sum(z, 'leads'), cv: cv(z), team: z[0].team})).filter(z => z.ld >= 25).sort((m, n) => n.cv - m.cv); return {c, ld: sum(r, 'leads'), avg: cv(r), top: reps[0]}; })
    .filter(y => y.top && y.ld >= 150 && y.top.cv >= y.avg * 1.25).sort((m, n) => n.top.cv / n.avg - m.top.cv / m.avg).slice(0, 2).forEach(y =>
      add('Sales', 3, `Route more ${y.c} leads to ${y.top.n}`, `${y.top.n} converts ${pct(y.top.cv)} of ${y.c} leads, against ${pct(y.avg)} for the channel overall.`,
        `Shift lead routing so ${y.top.n} handles a larger share of ${y.c} leads, and document their approach for the rest of the team.`, `Every 100 leads routed to ${y.top.n} instead of an average rep is about +${Math.round(100 * (y.top.cv - y.avg))} enrolments`, {channel: y.c}, 4e4));

  /* ---------- marketing channels ---------- */
  const allCh = D.channels.filter(r => inR(r, from, to)), prevCh = D.channels.filter(r => inR(r, from - 12, to - 12));
  const chans = Object.entries(group(allCh, 'channel')).map(([c, r]) => { const sp = sum(r, 'spend'), en = sum(r, 'enrolments'), ld = sum(r, 'leads'), rv = sum(r, y => y.enrolments * y.value);
    return {c, sp, en, ld, rv, cac: sp / en, cpl: sp / ld, roas: rv / sp, prev: sum(prevCh.filter(z => z.channel === c), 'enrolments')}; });
  if (chans.length >= 3) {
    const tsp = sum(chans, 'sp'), avgCac = tsp / sum(chans, 'en'), avgRoas = sum(chans, 'rv') / tsp, avgCpl = tsp / sum(chans, 'ld');
    const worst = chans.filter(y => y.sp / tsp >= .08 && y.cac > avgCac * 1.2).sort((m, n) => n.cac - m.cac).slice(0, 2), best = chans.filter(y => y.cac < avgCac * .75 && y.en >= 20).sort((m, n) => m.cac - n.cac).slice(0, 3);
    if (worst.length && best.length) {
      const moved = sum(worst, 'sp') * .15, net = moved / (sum(best, 'sp') / sum(best, 'en')) * .5 - sum(worst, y => y.sp * .15 / y.cac);
      if (net >= 3) add('Channels', 1, 'Shift budget toward the efficient channels', `${joinN(worst.map(y => y.c))} cost RM ${n0(Math.min(...worst.map(y => y.cac)))}${worst[1] ? ' to RM ' + n0(Math.max(...worst.map(y => y.cac))) : ''} per enrolment against an RM ${n0(avgCac)} average, while ${joinN(best.map(y => y.c))} cost RM ${n0(best.at(-1).cac)} or less.`,
        `Move about 15% of the ${joinN(worst.map(y => y.c))} budget (${rm(moved)}) into ${joinN(best.map(y => y.c))} in steps, tracking cost per enrolment after each step.`, `Indicative +${Math.round(net)} enrolments at the same total spend (assumes the extra budget earns half the current efficiency)`, {channel: worst[0].c}, net * 14000, [...worst, ...best].map(y => y.c));
    }
    chans.filter(y => y.roas >= avgRoas * 1.3 && y.sp / tsp < .1 && y.en >= 20).sort((m, n) => n.roas - m.roas).slice(0, 2).forEach(y => {
      const g = y.prev >= 10 ? y.en / y.prev - 1 : NaN, tip = (CH_TIP.find(t => y.c.includes(t[0])) || [0, 'Increase budget gradually and track cost per enrolment.'])[1];
      add('Channels', 3, `Invest more in ${y.c}`, `Return on ad spend is ${y.roas.toFixed(1)}x with only ${pct(y.sp / tsp, 0)} of the budget${ok(g) ? `; enrolments ${g >= 0 ? 'grew' : 'fell'} ${pct(Math.abs(g), 0)} on last year` : ''}.`, tip, `Each extra RM 10,000 at current efficiency is about ${(1e4 / y.cac).toFixed(1)} enrolments`, {channel: y.c}, y.roas * 1e4, [y.c]);
    });
    chans.filter(y => y.prev >= 30 && y.en < y.prev * .85).sort((m, n) => n.prev - n.en - (m.prev - m.en)).slice(0, 2).forEach(y =>
      add('Channels', 2, `${y.c} enrolments are down ${pct(1 - y.en / y.prev, 0)} on last year`, `${n0(y.en)} enrolments against ${n0(y.prev)} in the same period last year.`, 'Audit creative, targeting and landing pages for this channel, and check whether lead routing or follow-up changed.', `Recovering last year's level is about +${n0(y.prev - y.en)} enrolments`, {channel: y.c}, (y.prev - y.en) * 14000, [y.c]));
    chans.filter(y => y.cpl < avgCpl * .8 && y.cac > avgCac * 1.2 && y.sp / tsp >= .05).slice(0, 1).forEach(y =>
      add('Channels', 2, `${y.c}: cheap leads, weak conversion`, `Cost per lead is RM ${n0(y.cpl)} (average RM ${n0(avgCpl)}) but cost per enrolment is RM ${n0(y.cac)} (average RM ${n0(avgCac)}).`, 'Lead quality is the issue: tighten targeting and add qualification questions on forms so reps are not chasing low-intent leads.', null, {channel: y.c}, 5e4, [y.c]));
    const me = F.channel && chans.find(y => y.c === F.channel);
    if (me) add('Channels', 2, `${me.c} snapshot`, `Spend ${rm(me.sp)} (${pct(me.sp / tsp, 0)} of budget), ${n0(me.en)} enrolments, cost per enrolment RM ${n0(me.cac)} against RM ${n0(avgCac)} on average, ROAS ${me.roas.toFixed(1)}x.`,
      me.cac > avgCac * 1.1 ? 'Above-average cost: tighten targeting, cut the weakest campaigns and test new creative before adding budget.' : me.cac < avgCac * .9 ? 'Efficient channel: scale spend in 10 to 20% steps while watching cost per enrolment.' : 'Cost is in line with other channels: improve landing pages and follow-up speed rather than adding budget.', null, {}, 1e4, [me.c]);
  }
  /* ---------- pipeline and follow-up ---------- */
  const ST = D.stages.filter(y => fS(y) && inR(y, from, to)), STb = D.stages.filter(y => inR(y, from, to));
  if (ST.length) {
    const sS = rows => STAGES.map((_, i) => sum(rows, 's' + i)), t = sS(ST), b = sS(STb), ds = D.drops.filter(y => fS(y) && inR(y, from, to)), down = i => t[7] / (t[i + 1] || 1);
    const byReason = rows => Object.entries(group(rows, 'reason')).map(([k, z]) => [k, sum(z, 'n')]).sort((m, n) => n[1] - m[1]);
    t.slice(0, 7).map((v, i) => ({i, n: v - t[i + 1]})).sort((m, n) => n.n - m.n).slice(0, 2).forEach((l, k) => {
      const dr = byReason(ds.filter(y => y.ti === l.i)), tot = dr.reduce((s, y) => s + y[1], 0); if (l.n < 20 || !dr.length) return;
      add('Pipeline', k ? 2 : 1, `Biggest leak: ${TRANS[l.i]} (${n0(l.n)} prospects lost)`, `Only ${pct(t[l.i + 1] / t[l.i], 0)} of prospects move on at this step. Main reasons: ${dr.slice(0, 2).map(y => `${y[0]} (${pct(y[1] / tot, 0)})`).join(' and ')}.`,
        `${reasonAct(dr[0][0])} ${STAGE_ACT[l.i]}`, `Recovering 10% of these prospects is about +${Math.max(1, Math.round(l.n * .1 * down(l.i)))} enrolments`, {stage: l.i}, l.n * down(l.i) * 1400);
    });
    const rs = byReason(ds), rt = rs.reduce((s, y) => s + y[1], 0);
    if (rs.length && rt >= 30) add('Pipeline', 2, `${rs[0][0]} is the top reason prospects drop`, `${pct(rs[0][1] / rt, 0)} of ${n0(rt)} lost prospects${rs[1] ? `, followed by ${rs[1][0]} (${pct(rs[1][1] / rt, 0)})` : ''}.`, reasonAct(rs[0][0]), null, {stage: -1}, rs[0][1] * 300);
    const bStep = b.slice(0, 7).map((v, i) => b[i + 1] / v), leaks = [];
    Object.entries(group(ST, 'rep')).forEach(([rep, rows]) => { const s = sS(rows); for (let i = 0; i < 7; i++) if (s[i] >= 40) { const gap = bStep[i] - s[i + 1] / s[i]; if (gap > .05) leaks.push({rep, team: rows[0].team, i, rate: s[i + 1] / s[i], extra: s[i] * gap * s[7] / (s[i + 1] || 1)}); } });
    leaks.sort((m, n) => n.extra - m.extra).slice(0, F.rep ? 2 : 3).forEach(y => add('Pipeline', 2, `${y.rep}: weak at ${TRANS[y.i]} (${pct(y.rate, 0)} vs ${pct(bStep[y.i], 0)})`, `${y.rep} moves ${pct(y.rate, 0)} of prospects on at this step, against ${pct(bStep[y.i], 0)} for all reps.`,
      STAGE_ACT[y.i], `Matching the all-rep rate is about +${Math.max(1, Math.round(y.extra))} enrolments`, {team: y.team, rep: y.rep, stage: y.i}, y.extra * 14000));
    const allDr = D.drops.filter(y => inR(y, from, to)), shAll = Object.fromEntries(byReason(allDr)), totAll = Object.values(shAll).reduce((s, v) => s + v, 0);
    Object.entries(group(ds, 'rep')).map(([rep, rows]) => { const tr = sum(rows, 'n'), best = byReason(rows).map(([k, n]) => ({k, sh: n / tr, ix: (n / tr) / ((shAll[k] || 1) / totAll)})).filter(z => z.sh >= .08).sort((m, n) => n.ix - m.ix)[0]; return {rep, team: rows[0].team, tr, best}; })
      .filter(y => y.tr >= 40 && y.best && y.best.ix >= 1.5).sort((m, n) => n.best.ix - m.best.ix).slice(0, F.rep ? 1 : 2).forEach(y => add('Pipeline', 2, `${y.rep} loses ${y.best.ix.toFixed(1)}x more prospects to "${y.best.k}"`,
        `${pct(y.best.sh, 0)} of ${y.rep}'s lost prospects cite this, against ${pct((shAll[y.best.k] || 0) / totAll, 0)} across all reps.`, reasonAct(y.best.k), null, {team: y.team, rep: y.rep, stage: -1}, y.tr * 150));
    const fa = Object.entries(group(D.likes.filter(y => fS(y) && inR(y, from, to)), 'factor')).map(([f, z]) => ({f, ne: sum(z, 'ne'), nd: sum(z, 'nd')})), TE = sum(fa, 'ne'), TD = sum(fa, 'nd');
    if (TE >= 30 && TD >= 30) {
      const top = [...fa].sort((m, n) => n.ne - m.ne).slice(0, 3), hollow = fa.filter(y => y.nd / TD > .06 && (y.nd / TD) / ((y.ne / TE) || .001) >= 1.25).sort((m, n) => (n.nd / TD) / ((n.ne / TE) || .001) - (m.nd / TD) / ((m.ne / TE) || .001))[0];
      add('Pipeline', 3, `Lead with what enrolled students like: ${joinN(top.map(y => y.f))}`, `${top.map(y => `${y.f} (${pct(y.ne / TE, 0)})`).join(', ')} are cited most by students who went on to enrol.`,
        'Build the opening pitch and follow-up messages around these points, and train reps to ask which of them matters most to each prospect.', null, {}, 2e4);
      if (hollow) add('Pipeline', 3, `${hollow.f} attracts prospects who still drop`, `${pct(hollow.nd / TD, 0)} of prospects who dropped mention it, against ${pct(hollow.ne / TE, 0)} of enrolled students.`,
        'Interest alone does not close: pair this point with proof (outcomes, a scholarship or payment plan) and a clear next step in the same conversation.', null, {}, 1e4);
    }
  }
  const eF = ['faculty', 'level', 'mode', 'programme'].some(k => F[k]), sF = ['team', 'rep', 'channel'].some(k => F[k]);  // sales data is not split by programme, and enrolment data is not split by rep or channel
  return R.filter(y => (y.area !== 'Channels' || !F.channel || !y.chs || y.chs.includes(F.channel)) && (!eF || sF || ['Enrolment', 'Programmes'].includes(y.area)) && (!sF || eF || ['Sales', 'Channels', 'Pipeline'].includes(y.area)));
}

/* ---------- rendering ---------- */
let RECOS = [], RTAB = 'All';
const AREAS = ['All', 'Enrolment', 'Programmes', 'Sales', 'Pipeline', 'Channels'], PRI = {1: ['High priority', 'p1'], 2: ['Medium priority', 'p2'], 3: ['Opportunity', 'p3']};
const LAB = [['faculty', 'Faculty'], ['level', 'Level'], ['mode', 'Study mode'], ['programme', 'Programme'], ['team', 'Team'], ['rep', 'Rep'], ['channel', 'Channel']];
function drawTabs() { $('#recoTabs').innerHTML = AREAS.map(t => `<button data-t="${t}" aria-pressed="${t === RTAB}">${t} <span>${t === 'All' ? RECOS.length : RECOS.filter(r => r.area === t).length}</span></button>`).join(''); }
const OPEN = new Set();
function drawRecos() {
  const list = RECOS.filter(r => RTAB === 'All' || r.area === RTAB);
  $('#recoList').innerHTML = list.length ? list.map(r => `<details class="reco ${PRI[r.pri][1]}" data-k="${esc(r.title)}"${OPEN.has(r.title) ? ' open' : ''}><summary><span class="rtitle">${esc(r.title)}</span><span class="rtag">${r.area}</span><span class="rpri">${PRI[r.pri][0]}</span></summary>
    <div class="rbody"><p>${esc(r.finding)}</p><p><b>Recommended action:</b> ${esc(r.action)}</p>${r.impact ? `<p class="imp">${esc(r.impact)}</p>` : ''}<button class="btn ghost go" data-i="${RECOS.indexOf(r)}">Show me the data</button></div></details>`).join('')
    : '<p class="empty">No clear issues found for this selection. Performance is on or above target where data exists. Widen the date range or clear filters to look for opportunities elsewhere.</p>';
}
$('#recoList').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.k) d.open ? OPEN.add(d.dataset.k) : OPEN.delete(d.dataset.k); }, true);
$('#recoExpand').addEventListener('click', () => { RECOS.forEach(r => OPEN.add(r.title)); drawRecos(); });
$('#recoCollapse').addEventListener('click', () => { OPEN.clear(); drawRecos(); });
function renderRecos(x) {
  RECOS = buildRecos(x).sort((m, n) => m.pri - n.pri || n.w - m.w);
  $('#recoCtx').textContent = [`${lbl(x.from)} to ${lbl(x.to)}`, ...LAB.filter(([k]) => F[k]).map(([k, n]) => `${n}: ${F[k]}`)].join(' · ');
  const eF = ['faculty', 'level', 'mode', 'programme'].some(k => F[k]), sF = ['team', 'rep', 'channel'].some(k => F[k]);
  $('#recoNote').textContent = eF && !sF ? 'Showing enrolment and programme advice only: sales and marketing data is not split by programme, faculty or study mode.' : sF && !eF ? 'Showing sales and marketing advice only: enrolment data is not split by team, rep or channel.' : '';
  drawTabs(); drawRecos();
}
$('#recoTabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { RTAB = b.dataset.t; drawTabs(); drawRecos(); } });
$('#recoList').addEventListener('click', e => {
  const b = e.target.closest('button.go'); if (!b) return; const r = RECOS[+b.dataset.i];
  drill(r.drill, {Enrolment: '#enrolment', Programmes: '#enrolment', Sales: '#sales', Pipeline: '#pipeline', Channels: '#marketing'}[r.area]);
});
$('#recoCopy').addEventListener('click', async e => {
  const list = RECOS.filter(r => RTAB === 'All' || r.area === RTAB), btn = e.currentTarget;
  const txt = `Recommendations: ${$('#recoCtx').textContent}\n\n` + list.map((r, i) => `${i + 1}. [${r.area}, ${PRI[r.pri][0]}] ${r.title}\n   ${r.finding}\n   Action: ${r.action}${r.impact ? '\n   Impact: ' + r.impact : ''}`).join('\n\n') + '\n\nImpact figures are indicative estimates, not forecasts.';
  try { await navigator.clipboard.writeText(txt); btn.textContent = 'Copied'; } catch { btn.textContent = 'Copy not available here'; }
  setTimeout(() => { btn.textContent = 'Copy summary'; }, 2000);
});
