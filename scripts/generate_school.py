"""Synthetic HELP International School data -> private/school-data.js + an Excel workbook.
Learning areas and subjects follow the school's published programmes (preschool Foundation Stage, primary, secondary, Sixth Form options,
and the bilingual and dual programme). All numbers are random. Run: python scripts/generate_school.py (needs numpy, pandas, openpyxl)."""
import json, os, numpy as np, pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(2027)
months = pd.period_range("2025-01", "2026-10", freq="M"); MS = [str(p) for p in months]
STAGES = ["Preschool", "Primary", "Secondary", "Sixth Form"]; TRACKS = ["International", "Bilingual & Dual"]
YG = [("Preschool", y) for y in ("Nursery", "Kindergarten 1", "Kindergarten 2")] + [("Primary", f"Year {i}") for i in range(1, 7)] + [("Secondary", f"Year {i}") for i in range(7, 12)] + [("Sixth Form", f"Year {i}") for i in (12, 13)]
SI = {s: i for i, s in enumerate(STAGES)}
COH = [(i, 0) for i in range(16)] + [(i, 1) for i in range(9)]           # bilingual and dual track: preschool and Years 1-6 only
CAP0 = {0: 40, 1: 48, 2: 48, **{i: 72 for i in range(3, 9)}, **{i: 78 for i in range(9, 14)}, 14: 54, 15: 54}; CAPB = {0: 30, 1: 36, 2: 36, **{i: 48 for i in range(3, 9)}}
def cap(c, p):
    yg, t = c; v = (CAP0 if t == 0 else CAPB)[yg]
    if t == 1 and yg in (0, 1, 3) and p >= pd.Period("2025-09"): v *= 1.2
    if t == 1 and yg in (2, 4) and p >= pd.Period("2026-09"): v *= 1.2
    if t == 0 and yg == 9 and p >= pd.Period("2026-09"): v *= 1.1
    return int(round(v))
base_u = lambda c: ({"Preschool": .76, "Primary": .86, "Secondary": .82, "Sixth Form": .6} if c[1] == 0 else {"Preschool": .66, "Primary": .62})[YG[c[0]][0]]
off = {c: rng.normal(0, .05) for c in COH}; ut = lambda c, y: float(np.clip(base_u(c) + off[c] + (.03 if c[1] else .01) * (y - 2025), .45, .97))
RET = {c: float(np.clip({2: .90, 8: .88 if c[1] == 0 else .85, 13: .84, 14: .93}.get(c[0], .94 if c[1] == 0 or c[0] < 3 else .92) + rng.normal(0, .01), .78, .97)) for c in COH}
ENTRY = {0, 1, 3, 9, 14}
def prev(c):
    yg, t = c
    if yg == 0: return []
    if yg == 9: return [(8, 0), (8, 1)]
    return [(yg - 1, t)]
H = {c: int(round(cap(c, months[0]) * float(np.clip(base_u(c) + off[c], .4, .95)))) for c in COH}
enrol = []
for mi, p in enumerate(months):
    m = p.month; cp = {c: cap(c, p) for c in COH}; J = {c: 0 for c in COH}; LV = {c: 0 for c in COH}; G = {c: 0 for c in COH}
    if m == 9:
        new = {}
        for c in COH:
            ret = sum(H[q] for q in prev(c)); join = max(0, int(round(cp[c] * ut(c, p.year) - ret + rng.normal(0, 2)))) if c[0] in ENTRY else int(rng.binomial(max(cp[c] - ret, 0), .02))
            join = max(0, min(join, cp[c] - ret)); new[c] = ret + join; J[c] = join   # a cohort can start the year slightly over capacity when many pupils are promoted
        H = new
    else:
        for c in COH:
            h = H[c]
            if m == 7: lv = int(rng.binomial(h, 1 - RET[c])) if c[0] < 15 else 0; gr = h - lv if c[0] == 15 else 0; h2 = h - lv - gr; jn = 0
            else: lv = int(rng.binomial(h, .009 if m == 1 else .003)); gr = 0; jn = int(rng.binomial(max(cp[c] - h + lv, 0), {1: .012, 4: .008}.get(m, .003))); h2 = h - lv + jn
            H[c] = h2; J[c] = jn; LV[c] = lv; G[c] = gr
    for c in COH: enrol.append([mi, c[0], c[1], H[c], cp[c], J[c], LV[c], G[c]])
E = pd.DataFrame(enrol, columns=["mi", "yg", "t", "enrolled", "cap", "join", "leave", "grad"]); E["s"] = E.yg.map(lambda i: SI[YG[i][0]])

# ---- admissions funnel (grouped by the month the child started, or would have started) ----
RA = ["Fees too high", "Chose another school", "Location or commute", "Programme or curriculum fit", "Chinese level or bilingual workload", "No seat or waiting list", "Relocation or family plans", "Wants a different intake date", "Unreachable or no response", "Assessment outcome", "Sibling discount or scholarship not available"]
TA = ["Enquiry \u2192 Tour", "Tour \u2192 Application", "Application \u2192 Assessment", "Assessment \u2192 Offer", "Offer \u2192 Enrolled"]
WA = [{8: 5, 0: 3, 2: 3, 3: 2, 7: 1.5, 1: 2}, {0: 4, 1: 3.5, 2: 2, 3: 2.5, 4: 2, 7: 1}, {8: 3, 7: 2, 1: 2, 3: 1.5, 6: 2}, {9: 4, 5: 3, 4: 1.5}, {0: 4, 1: 4, 4: 2.5, 6: 2, 10: 2, 7: 1.5, 5: .8}]
FL = ["International curriculum (IPC, IGCSE, A-Level)", "Bilingual English\u2013Mandarin programme", "Small classes and caring teachers", "Singapore Maths and STEM", "Drama, music and arts", "Entrepreneurship, financial literacy and digital citizenship",
      "Campus and facilities", "Pathway to HELP University", "Fees and value", "Results and university outcomes", "Safe, nurturing environment", "Location and convenience"]
LWE = {0: [1.5, 2.5, 3, 0, 1.5, 0, 2, .5, 1.5, 0, 3.5, 2], 1: [3, 2.5, 2.5, 3, 1.5, 2, 2, .8, 1.5, .5, 2.5, 2], 2: [3, 0, 2.5, 1.5, 2.5, 2.5, 2, 1.5, 1.5, 2.5, 1.5, 1.5], 3: [3, 0, 2, 0, 1, 1, 1.5, 3, 1, 4, 1, 1.2]}
DM = np.array([1, .9, 1, 1, 1, .8, 1.3, .9, .4, .9, 1, 1.5])
LVL = ["Strong foundation", "Some foundation", "No prior Chinese"]; LSH = {0: [.15, .25, .60], 1: [.30, .35, .35]}; LOFF = np.array([.97, .92, .82]); LACC = np.array([.88, .78, .62]); LSUP = np.array([.10, .45, .85])
adm, drops, likes, chn = [], [], [], []
for mi in range(len(months)):
    for s in range(4):
        for t in (0, 1):
            if t == 1 and s > 1: continue
            r = E[(E.mi == mi) & (E.s == s) & (E.t == t)]; Jt = int(r["join"].sum())
            if Jt == 0: continue
            if t == 1:
                w = np.array(LSH[s]) * LOFF * LACC; Jl = rng.multinomial(Jt, w / w.sum()); Ol = np.maximum(Jl, np.round(Jl / LACC * (1 + rng.normal(0, .04, 3)))).astype(int); Sl = np.maximum(Ol, np.round(Ol / LOFF * (1 + rng.normal(0, .03, 3)))).astype(int)
                Su = np.minimum(Jl, np.round(Jl * LSUP * (1 + rng.normal(0, .06, 3)))).astype(int)
                for l in range(3): chn.append([mi, s, l, int(Sl[l]), int(Ol[l]), int(Jl[l]), int(Su[l])])
                O, S = int(Ol.sum()), int(Sl.sum())
            else:
                O = max(Jt, int(round(Jt / rng.uniform(.72, .88)))); S = max(O, int(round(O / rng.uniform(.86, .95))))
            A = max(S, int(round(S / rng.uniform(.92, .98)))); T = max(A, int(round(A / rng.uniform(.55, .7)))); Ee = max(T, int(round(T / rng.uniform(.42, .55)))); fn = [Ee, T, A, S, O, Jt]
            adm.append([mi, s, t] + fn)
            for i in range(5):
                n = fn[i] - fn[i + 1]
                if n <= 0: continue
                w = np.zeros(len(RA))
                for k, v in WA[i].items(): w[k] = v
                if t == 0: w[4] = 0
                cnt = rng.multinomial(n, w / w.sum())
                for k in np.nonzero(cnt)[0]: drops.append([mi, s, t, i, int(k), int(cnt[k])])
            w = np.array(LWE[s], float)
            if t == 0: w[1] = 0
            wd = w * DM; ne = rng.multinomial(int(round(Jt * 1.7)), w / w.sum()); nd = rng.multinomial(int(round(((O - Jt) + (A - O) * .3) * 1.3)), wd / wd.sum())
            for f in range(len(FL)):
                if ne[f] or nd[f]: likes.append([mi, s, t, f, int(ne[f]), int(nd[f])])

# ---- learning areas and subjects ----
PRE = ["Social and emotional development", "Communication and language", "Knowledge and understanding of the world", "Literacy", "Mathematics", "Physical development", "Expressive arts and design"]
PRI = ["International Primary Curriculum", "Singapore Mathematics", "English", "Science", "STEM", "Mandarin", "Bahasa Malaysia", "Music", "Physical Education", "Digital Citizenship", "Financial Literacy", "Islamic Studies"]
SEC = ["English and Drama", "Mathematics", "Science", "Humanities", "Design and Technology", "Computer Science", "Entrepreneurial and Enrichment", "Music", "Physical Education", "Mandarin", "Bahasa Malaysia", "PSHE, Careers and Digital Citizenship", "Islamic Studies"]
SIX = ["Mathematics", "Further Mathematics", "Biology", "Chemistry", "Physics", "Business", "Economics", "English Literature", "Psychology", "Sociology", "Art and Design", "Design Technology", "Computer Science", "Project Purpose", "Independent Research"]
AREAS = [(0, a) for a in PRE] + [(1, a) for a in PRI] + [(2, a) for a in SEC] + [(3, a) for a in SIX]
B = {  # (International, Bilingual & Dual) share meeting the expected standard; Sixth Form = share predicted A*-B
 0: [(.84, .84), (.78, .70), (.80, .80), (.74, .68), (.78, .78), (.90, .90), (.88, .88)],
 1: [(.80, .80), (.82, .84), (.86, .80), (.78, .78), (.80, .80), (.56, .90), (.68, .70), (.86, .86), (.90, .90), (.88, .88), (.84, .84), (.90, .90)],
 2: [(.78,), (.72,), (.74,), (.76,), (.82,), (.80,), (.85,), (.87,), (.90,), (.66,), (.70,), (.88,), (.90,)],
 3: [(.62,), (.58,), (.66,), (.60,), (.58,), (.70,), (.66,), (.68,), (.70,), (.72,), (.78,), (.74,), (.68,), (.80,), (.76,)]}
SHARE = {1: {3: .5, 4: .5, 10: 1, 6: .52, 11: .38}, 2: {10: .52, 12: .38}, 3: [.38, .12, .30, .26, .20, .28, .24, .12, .26, .10, .10, .08, .12, .30, .25]}
YGSET = {(1, 3): {7, 8}, (1, 4): {7, 8}}      # Science and STEM run in Years 5 and 6
CKP = {3: 0, 6: .02, 10: -.035, 12: -.01}; learn = []
for mi, p in enumerate(months):
    if p.month not in CKP or (p.month == 10 and p.year == 2025 and False): continue
    for ai, (s, name) in enumerate(AREAS):
        local = ai - sum(1 for q in AREAS[:ai] if q[0] != s) + 0
        k = [q for q in AREAS if q[0] == s].index((s, name))
        for t in ((0, 1) if s < 2 else (0,)):
            rows = E[(E.mi == mi) & (E.s == s) & (E.t == t)]; sel = YGSET.get((s, k)); hc = int(rows[rows.yg.isin(sel)].enrolled.sum()) if sel else int(rows.enrolled.sum())
            sh = SHARE[3][k] if s == 3 else SHARE.get(s, {}).get(k, 1); a = int(round(hc * sh * rng.normal(1, .03)))
            if a <= 0: continue
            rate = float(np.clip(B[s][k][min(t, len(B[s][k]) - 1)] + CKP[p.month] + .01 * (p.year - 2025) + rng.normal(0, .025), .3, .97)); learn.append([mi, s, t, ai, a, int(rng.binomial(a, rate))])

# ---- leavers by reason ----
LR = ["Relocation or family move", "Fees or affordability", "Moved to another school", "Curriculum or programme fit", "Chinese language demands", "Prefers a national curriculum", "University pathway abroad", "Settling in or wellbeing", "Other or not given"]
leave = []
for (mi, s, t), g in E.groupby(["mi", "s", "t"]):
    n = int(g.leave.sum())
    if n <= 0: continue
    w = np.array([4, 3, 2.5, 1.2, 2.5 if t == 1 else 0, 1.2, {0: 0, 1: 0, 2: .5, 3: 3}[s], 1, 1], float); cnt = rng.multinomial(n, w / w.sum())
    for k in np.nonzero(cnt)[0]: leave.append([mi, s, t, int(k), int(cnt[k])])

dims = {"months": MS, "stages": STAGES, "tracks": TRACKS, "yg": [list(x) for x in YG], "reasons": RA, "trans": TA, "factors": FL, "levels": LVL, "areas": [[s, a] for s, a in AREAS], "leaveReasons": LR}
data = {"dims": dims, "enrol": E[["mi", "yg", "t", "enrolled", "cap", "join", "leave", "grad"]].values.tolist(), "adm": adm, "drops": drops, "likes": likes, "chn": chn, "learn": learn, "leave": leave}
open(os.path.join(ROOT, "school-data.js"), "w").write("window.SCHOOL = " + json.dumps(data, separators=(",", ":")) + ";\n")

# ---- Excel workbook ----
F = "Arial"; HDR = PatternFill("solid", fgColor="14262E"); wb = Workbook(); ws = wb.active; ws.title = "README"
def sheet(name, cols, rows, fmts=None, formulas=None, widths=None):
    w = wb.create_sheet(name)
    for j, h in enumerate(cols, 1):
        c = w.cell(1, j, h); c.font = Font(name=F, bold=True, color="FFFFFF", size=10); c.fill = HDR; c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); w.column_dimensions[L(j)].width = (widths or {}).get(h, 15)
    w.row_dimensions[1].height = 32
    for i, r in enumerate(rows, 2):
        for j, v in enumerate(r, 1):
            h = cols[j - 1]; x = formulas[h].format(r=i) if formulas and h in formulas else v; c = w.cell(i, j, x); c.font = Font(name=F, size=10)
            if fmts and h in fmts: c.number_format = fmts[h]
    w.freeze_panes = "A2"; w.auto_filter.ref = f"A1:{L(len(cols))}{len(rows) + 1}"
dt = lambda mi: pd.Period(MS[mi]).to_timestamp().date(); PCT = "0.0%"; MF = {"Month": "mmm yyyy"}
sheet("School_Enrolment", ["Month", "Stage", "Year group", "Track", "Enrolled", "Capacity", "Utilisation", "Joiners", "Leavers", "Graduated"], [[dt(r.mi), STAGES[SI[YG[r.yg][0]]], YG[r.yg][1], TRACKS[r.t], r.enrolled, r.cap, None, r.join, r.leave, r.grad] for r in E.itertuples()], {**MF, "Utilisation": PCT}, {"Utilisation": "=IFERROR(E{r}/F{r},0)"}, {"Year group": 16, "Track": 18})
sheet("School_Admissions", ["Month", "Stage", "Track", "Enquiries", "Tours", "Applications", "Assessments", "Offers", "Enrolled", "Enquiry to enrolled", "Offer acceptance"], [[dt(a[0]), STAGES[a[1]], TRACKS[a[2]]] + a[3:] + [None, None] for a in adm], {**MF, "Enquiry to enrolled": PCT, "Offer acceptance": PCT}, {"Enquiry to enrolled": "=IFERROR(I{r}/D{r},0)", "Offer acceptance": "=IFERROR(I{r}/H{r},0)"}, {"Track": 18})
sheet("School_Drop_Reasons", ["Month", "Stage", "Track", "Step lost at", "Reason", "Families lost"], [[dt(d[0]), STAGES[d[1]], TRACKS[d[2]], TA[d[3]], RA[d[4]], d[5]] for d in drops], MF, None, {"Track": 18, "Step lost at": 26, "Reason": 42})
sheet("School_Liked_Factors", ["Month", "Stage", "Track", "Factor", "Mentions - enrolled", "Mentions - declined"], [[dt(d[0]), STAGES[d[1]], TRACKS[d[2]], FL[d[3]], d[4], d[5]] for d in likes], MF, None, {"Track": 18, "Factor": 56})
sheet("School_Chinese_Level", ["Month", "Stage", "Chinese level", "Assessed", "Offered", "Enrolled", "Supplementary classes", "Offer rate", "Acceptance rate"], [[dt(c[0]), STAGES[c[1]], LVL[c[2]], c[3], c[4], c[5], c[6], None, None] for c in chn], {**MF, "Offer rate": PCT, "Acceptance rate": PCT}, {"Offer rate": "=IFERROR(E{r}/D{r},0)", "Acceptance rate": "=IFERROR(F{r}/E{r},0)"}, {"Chinese level": 20})
sheet("School_Learning", ["Month", "Stage", "Track", "Learning area", "Students assessed", "Meeting expected standard", "Share meeting"], [[dt(c[0]), STAGES[c[1]], TRACKS[c[2]], AREAS[c[3]][1], c[4], c[5], None] for c in learn], {**MF, "Share meeting": PCT}, {"Share meeting": "=IFERROR(F{r}/E{r},0)"}, {"Track": 18, "Learning area": 40})
sheet("School_Leavers", ["Month", "Stage", "Track", "Reason", "Students"], [[dt(c[0]), STAGES[c[1]], TRACKS[c[2]], LR[c[3]], c[4]] for c in leave], MF, None, {"Track": 18, "Reason": 34})
for i, tx in enumerate(["HELP International School - synthetic data", "", "All figures are SYNTHETIC (random, seed 2027). Learning areas and subjects follow the school's published programmes; the numbers do not describe real results.", "",
  "School_Enrolment: monthly headcount by year group and track (Preschool: Nursery, Kindergarten 1-2; Primary: Years 1-6; Secondary: Years 7-11; Sixth Form: Years 12-13). The Bilingual & Dual track covers preschool and Years 1-6.",
  "School_Admissions / Drop_Reasons / Liked_Factors: families grouped by the month the child started (or would have started). School_Chinese_Level: the bilingual interview and short assessment of Chinese level.",
  "School_Learning: share meeting the expected standard by learning area (preschool Foundation Stage areas, primary and secondary subjects). For Sixth Form options the figure is the share predicted A*-B.",
  "Year group 'Year 13' leavers each July are graduates (column Graduated) and are not counted as attrition."], 1): ws.cell(i, 1, tx).font = Font(name=F, size=13 if i == 1 else 10, bold=i == 1)
ws.column_dimensions["A"].width = 150
wb.save(os.path.join(ROOT, "data", "HELP_International_School_Synthetic_Data.xlsx")); print("ok", {k: len(v) for k, v in data.items() if k != "dims"})
