"""Generates synthetic Help University data -> Excel workbook + data.js for the dashboard.
Run: python scripts/generate_data.py   (needs numpy, pandas, openpyxl)"""
import json, os, numpy as np, pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(2026)

# ---------- 1. Programme enrolment (intake x programme) ----------
PU,CT_,BE,SP,LW,ED,CC,HT,PS,GR = ("Pre-University","Computing & Technology","Business & Economics","Social Sciences & Psychology","Law","Education",
    "Communication & Creative Industries","Hospitality & Tourism","Professional & Short Courses","Graduate Research")
ODL = "Online (ODL)"
# faculty, programme, level, relative size per intake, first-year fee RM, international share, ODL (online) share: 0 = on-campus only, 1 = ODL only
PROG = [
 (PU,"Foundation in Arts","Pre-University",50,11000,.25,0),(PU,"Foundation in Science","Pre-University",38,11500,.27,0),
 (ED,"Cambridge International Certificate in Teaching and Learning","Certificate",12,4500,.10,0),(PS,"Malaysian University English Test Preparatory Course","Certificate",30,1800,.30,0),
 (ED,"Cambridge International Diploma in Teaching and Learning","Diploma",10,7000,.10,0),(BE,"Diploma in Business","Diploma",60,9500,.12,0),
 (CC,"Diploma in Communication","Diploma",28,9200,.10,0),(ED,"Diploma in Early Childhood Education","Diploma",35,8500,.08,0),
 (ED,"Diploma in Education","Diploma",22,8800,.08,0),(CT_,"Diploma in Information Technology","Diploma",40,9800,.15,0),
 (BE,"Bachelor in Accounting (Honours)","Degree",55,15500,.20,0),(CC,"Bachelor in Communication (Media Studies) (Honours)","Degree",28,14000,.16,0),
 (HT,"Bachelor in Hospitality Management (Honours)","Degree",24,14500,.18,0),(CT_,"Bachelor in Information Technology (Data Analytics) (Honours)","Degree",30,15500,.24,0),
 (BE,"Bachelor in International Business (Honours)","Degree",32,14800,.30,0),(BE,"Bachelor in Marketing (Honours)","Degree",36,14500,.18,0),
 (BE,"Bachelor of Business (Entrepreneurship) (Honours)","Degree",18,14200,.15,0),(BE,"Bachelor of Business (Finance) (Honours)","Degree",34,15200,.20,0),
 (BE,"Bachelor of Business (Human Resource Management) (Honours)","Degree",22,14300,.14,0),(BE,"Bachelor of Business Analytics (Honours)","Degree",28,15800,.26,0),
 (SP,"Bachelor of Business Psychology (Honours)","Degree",26,15500,.18,0),(CC,"Bachelor of Communication (Marketing Communication) (Honours)","Degree",26,14200,.16,0),
 (CT_,"Bachelor of Computer Science (Honours)","Degree",40,16500,.28,0),(ED,"Bachelor of Early Childhood Education (Honours)","Degree",24,13000,.08,0),
 (BE,"Bachelor of Economics (Honours)","Degree",20,14000,.18,0),(CT_,"Bachelor of Information Technology (Honours)","Degree",38,15500,.24,0),
 (CT_,"Bachelor of Information Technology (Honours) (2U1i)(Work-Based Learning)","Degree",16,14500,.10,0),(LW,"Bachelor of Laws (Honours)","Degree",40,18500,.14,0),
 (BE,"Bachelor of Management (Honours)","Degree",30,14500,.18,0),(SP,"Bachelor of Psychology (Honours)","Degree",65,16000,.18,0),
 (HT,"Bachelor of Tourism Management (Honours)","Degree",16,14000,.16,0),(LW,"UK Degree Transfer Programme (Law)","Degree",14,22000,.20,0),
 (CT_,"Master in Artificial Intelligence","Master's Degree",14,30000,.50,.40),(CC,"Master in Communication and Creative Industries","Master's Degree",8,20000,.35,1),
 (CT_,"Master in Cybersecurity","Master's Degree",10,24000,.45,1),(BE,"Master of Accounting and Finance","Master's Degree",8,23000,.40,0),
 (BE,"Master of Business Administration","Master's Degree",22,28000,.45,.35),(SP,"Master of Clinical Psychology","Master's Degree",10,32000,.20,0),
 (BE,"Master of Corporate Governance","Master's Degree",6,22000,.30,0),(LW,"Master of Cyber Law","Master's Degree",6,24000,.40,1),
 (CT_,"Master of Data Science","Master's Degree",12,25000,.50,0),(ED,"Master of Education (Teaching and Learning)","Master's Degree",14,19000,.20,.45),
 (BE,"Master of Entrepreneurship","Master's Degree",6,21000,.30,0),(BE,"Master of Human Resource Development","Master's Degree",8,21000,.25,0),
 (GR,"Master of Philosophy (MPhil)","Master's Degree",4,22000,.45,0),(SP,"Master of Philosophy (Psychology)","Master's Degree",3,23000,.40,0),
 (BE,"Master of Project Management","Master's Degree",10,23000,.35,0),(BE,"Master of Science in Economic Crime Management","Master's Degree",6,24000,.30,0),
 (SP,"Masters in Counselling","Master's Degree",15,22000,.30,0),
 (BE,"Doctor of Business Administration","Doctorate",6,42000,.45,0),(GR,"Doctor of Philosophy","Doctorate",5,36000,.55,.35),
 (SP,"Doctor of Philosophy (Psychology)","Doctorate",3,34000,.50,0),(ED,"Doctor of Philosophy in Education","Doctorate",3,34000,.40,0),
 (CC,"Malaysia's 1st DJ Course at a University","Professional",12,3500,.10,0),(PS,"Polygraph Examiner's Course","Professional",6,9500,.10,0)]
SC = 560/sum(p[3] for p in PROG)  # keep total enrolment per intake in line with the sales team's volumes
SEASON = {1:1.0, 5:.75, 9:1.25}
MON = {1:'Jan',5:'May',9:'Sep'}
enrol = []
growth = {p[1]: rng.uniform(.03,.13) for p in PROG}
for yi, y in enumerate([2024,2025,2026]):
    for m, s in SEASON.items():
        for fac, name, lvl, base, fee, intl, osh in PROG:
            tot = base*SC*s*(1+growth[name])**yi*rng.normal(1,.06)
            ttg = base*SC*s*1.07**yi*1.02
            osh_y = 1 if osh >= 1 else (min(.9, osh*(1+.10*yi)) if osh else 0)
            for mode, share, f, ish in (("On-campus",1-osh_y,fee,intl),(ODL,osh_y,fee if osh >= 1 else int(round(fee*.8,-2)),min(.8,intl+.15))):
                if share <= 0: continue
                enrolled = int(round(tot*share*rng.normal(1,.05))); target = max(1,int(round(ttg*share)))
                offers = max(enrolled, int(round(enrolled/rng.uniform(.50,.62)))); apps = max(offers, int(round(offers/rng.uniform(.66,.80))))
                ni = min(enrolled, int(round(enrolled*np.clip(ish*(1+.04*yi)+rng.normal(0,.03),.02,.9))))
                enrol.append(dict(intake=f"{MON[m]} {y}", year=y, m=m, faculty=fac, programme=name, level=lvl, mode=mode,
                                  applications=apps, offers=offers, enrolled=enrolled, target=target, intl=ni, fee=f))
enrol = pd.DataFrame(enrol)

# ---------- 2. Sales (individual, monthly) ----------
TEAMS = {"Schools & Pre-U Outreach":(13000,6,["Aisyah Rahman","Daniel Tan","Priya Nair","Wei Jie Lim"]),
         "Digital Acquisition":(12500,7,["Nurul Huda","Marcus Lee","Siti Zulaikha","Kavitha Raj"]),
         "International Recruitment":(17000,5,["Hafiz Ismail","Jasmine Ooi","Arjun Menon","Farah Aziz"]),
         "Postgraduate & Corporate":(24000,3,["Ethan Wong","Sarah Chong","Ravi Kumar","Nadia Yusof"])}
SMON = {1:1.3,2:1.0,3:.8,4:1.0,5:1.2,6:.7,7:.8,8:1.3,9:1.2,10:.7,11:.6,12:.9}
months = pd.period_range("2025-01","2026-10",freq="M")
sales = []
for team,(val,bt,reps) in TEAMS.items():
    for rep in reps:
        skill, slope = rng.uniform(.75,1.28), rng.normal(.004,.008)
        for mi, p in enumerate(months):
            tg = max(1,int(round(bt*SMON[p.month]*(1+.012*mi)*rng.normal(1,.04))))
            en = max(0,int(round(tg*skill*(1+slope*mi)*rng.normal(1,.14))))
            ap = max(en,int(round(en/rng.uniform(.42,.55))))
            ql = max(ap,int(round(ap/rng.uniform(.40,.50))))
            ld = max(ql,int(round(ql/rng.uniform(.38,.50))))
            sales.append(dict(month=str(p), year=p.year, m=p.month, team=team, rep=rep, leads=ld, qualified=ql,
                applications=ap, enrolments=en, target=tg, meetings=int(round(ql*rng.uniform(1.4,2.0))),
                resp=round(float(np.clip(rng.normal(4.5,1.2)/skill,.5,14)),1), value=int(round(val*rng.normal(1,.06),-1))))
sales = pd.DataFrame(sales)

# ---------- 3. Marketing channels (monthly; reconciles to sales funnel totals) ----------
CH = {"Meta Ads":(.22,.17,38),"Google Ads":(.18,.19,62),"TikTok":(.10,.06,28),"RedNote":(.06,.05,34),
      "Organic Search (non-Google)":(.05,.06,8),"AI Search & Chatbots":(.04,.05,15),
      "Education Fairs":(.12,.20,85),"Agent & Referral":(.12,.24,45),"Email & CRM":(.09,.07,9)}
TW = {"RedNote":lambda mi:.6+.05*mi, "AI Search & Chatbots":lambda mi:.15+.12*mi, "Organic Search (non-Google)":lambda mi:1+.01*mi}  # growth over time
names = list(CH)
# which channels each team leans on (weights), plus a fixed random strength per rep and channel so individual reps stand out
AFF = {"Schools & Pre-U Outreach":dict(zip(names,[.8,.6,.5,.2,.6,.3,3,1.5,1])),
       "Digital Acquisition":dict(zip(names,[3,3,3,1.5,1.5,2,.2,.3,1.5])),
       "International Recruitment":dict(zip(names,[1,1,.5,3,.8,.8,1,3,.6])),
       "Postgraduate & Corporate":dict(zip(names,[.6,2,.1,.1,1.2,1.2,.6,1.5,2.5]))}
repaff = {r: rng.lognormal(0,.35,len(names)) for r in sales.rep.unique()}
repchan = []
for r in sales.to_dict("records"):
    mi = months.get_loc(pd.Period(r["month"],freq="M")); a = np.array([AFF[r["team"]][c] for c in names])*repaff[r["rep"]]
    tw = np.array([TW.get(c,lambda k:1)(mi) for c in names]); wl = a*tw*np.array([CH[c][0] for c in names]); we = a*tw*np.array([CH[c][1] for c in names])
    en = rng.multinomial(r["enrolments"],we/we.sum()); ap = en+rng.multinomial(r["applications"]-r["enrolments"],wl/wl.sum()); ld = ap+rng.multinomial(r["leads"]-r["applications"],wl/wl.sum())
    for i,c in enumerate(names):
        if ld[i] > 0: repchan.append(dict(month=r["month"], year=r["year"], m=r["m"], team=r["team"], rep=r["rep"], channel=c, leads=int(ld[i]), applications=int(ap[i]), enrolments=int(en[i])))
repchan = pd.DataFrame(repchan)
tot = repchan.groupby(["month","channel"])[["leads","applications","enrolments"]].sum()
chan = []
for mi, p in enumerate(months):
    t = sales[sales.month==str(p)]; blended = int(round((t.enrolments*t.value).sum()/max(t.enrolments.sum(),1),-1))
    for c in names:
        ld, ap, en = tot.loc[(str(p),c)] if (str(p),c) in tot.index else (0,0,0)
        spend = int(round(ld*CH[c][2]*6*rng.normal(1,.12)*(1+.008*mi)))
        clicks = int(round(ld/rng.uniform(.06,.12)))
        chan.append(dict(month=str(p), year=p.year, m=p.month, channel=c, spend=spend,
            impressions=int(round(clicks/rng.uniform(.012,.03))), clicks=clicks, leads=int(ld),
            applications=int(ap), enrolments=int(en), value=int(round(blended*rng.normal(1,.05),-1))))
chan = pd.DataFrame(chan)

# ---------- 4. Follow-up pipeline: stages, why prospects drop, what they like ----------
STAGES = ["Leads","Contacted","Qualified","Counselling","Campus visit","Applied","Offer","Enrolled"]
TRANS = [f"{STAGES[i]} \u2192 {STAGES[i+1]}" for i in range(7)]
REASONS = ["Fees too high / affordability","Chose a competitor","Unreachable / no response","Slow follow-up, lost interest","Entry requirements not met","Wrong programme / changed mind",
           "Wants a later intake","Location / relocation","Scholarship or aid not available","Visa / immigration delays","Accreditation or recognition concerns","Family or personal reasons","Incomplete documents"]
RW = [{2:6,3:2,5:1}, {4:3,5:3,0:2,6:1.5,2:1.5,7:.5}, {3:4,2:3,1:1.5,6:1,0:1.2,11:.5}, {7:3,11:2,0:1.5,3:1.5,5:1,6:1},
      {0:4,1:3,8:2.5,10:1.5,6:1.5,7:1,5:1,11:1,9:.8}, {12:4,4:3,11:.8,1:1,9:1}, {1:3.5,0:3,9:2.5,8:2,6:1.5,11:1.5,7:.8,10:.5}]  # reason weights for each stage transition
FACTORS = ["Reputation & brand","Scholarships & financial aid","Programme quality & curriculum","Career outcomes & industry links","Small classes & lecturer support","Campus & location",
           "Flexible study (ODL / part-time)","Pathways & transfer options","Affordable fees & payment plans","Friendly, responsive counsellors","International community","Accreditation & recognition"]
FE = [2,3,3,2.5,2,1.5,1,1.2,2,2.5,.8,1.5]; FD = [3,1,2.5,2,1.2,2,1,.8,.6,2,.6,1.5]   # how often enrolled / dropped prospects cite each factor
LM = {"Schools & Pre-U Outreach":{5:1.5,1:1.4}, "Digital Acquisition":{6:1.8}, "International Recruitment":{10:2.5,7:1.8,1:1.3}, "Postgraduate & Corporate":{3:1.8,6:1.6}}
reps_list = [(rep, team) for team,(_,_,reps_) in TEAMS.items() for rep in reps_]; rix = {r:i for i,(r,_) in enumerate(reps_list)}; mix = {str(p):i for i,p in enumerate(months)}
rr = {rep: rng.lognormal(0,.25,len(REASONS)) for rep,_ in reps_list}; rl = {rep: rng.lognormal(0,.25,len(FACTORS)) for rep,_ in reps_list}
avg_resp = sales.resp.mean(); P_st, P_dr, P_lk, L_st, L_dr, L_lk = [], [], [], [], [], []
for r in sales.to_dict("records"):
    Ld, Q, A, E = r["leads"], r["qualified"], r["applications"], r["enrolments"]
    C = int(min(Ld, max(Q, round(Ld*np.clip(.93-.015*r["resp"]+rng.normal(0,.015),.72,.95)))))
    G = int(min(Q, max(A, round(Q*rng.uniform(.68,.80))))); V = int(min(G, max(A, round(A*rng.uniform(1.25,1.6))))); O = int(min(A, max(E, round(E/rng.uniform(.50,.62)))))
    st = [Ld,C,Q,G,V,A,O,E]; mi, ri, team, rep = mix[r["month"]], rix[r["rep"]], r["team"], r["rep"]
    P_st.append([mi, ri]+st); L_st.append(dict(month=r["month"], team=team, rep=rep, **{f"s{i}":v for i,v in enumerate(st)}))
    for i in range(7):
        n = st[i]-st[i+1]
        if n <= 0: continue
        w = np.zeros(len(REASONS))
        for k,v in RW[i].items(): w[k] = v
        w[3] *= (r["resp"]/avg_resp)**1.5; w[2] *= r["resp"]/avg_resp; w[9] *= 3 if team == "International Recruitment" else .3
        w[0] *= 1.5 if team == "Schools & Pre-U Outreach" else 1; w[1] *= 1.4 if team == "Digital Acquisition" else 1
        w = w*rr[rep]; cnt = rng.multinomial(n, w/w.sum())
        for k in np.nonzero(cnt)[0]:
            P_dr.append([mi, ri, i, int(k), int(cnt[k])]); L_dr.append(dict(month=r["month"], year=r["year"], team=team, rep=rep, stage=TRANS[i], reason=REASONS[k], n=int(cnt[k])))
    mod = np.array([LM[team].get(f,1) for f in range(len(FACTORS))])*rl[rep]
    pe = np.array(FE)*mod; pd_ = np.array(FD)*mod
    ne = rng.multinomial(int(round(E*1.8)), pe/pe.sum()); nd = rng.multinomial(int(round(max(G-E,0)*1.3)), pd_/pd_.sum())
    for f in range(len(FACTORS)):
        if ne[f] or nd[f]:
            P_lk.append([mi, ri, f, int(ne[f]), int(nd[f])]); L_lk.append(dict(month=r["month"], year=r["year"], team=team, rep=rep, factor=FACTORS[f], ne=int(ne[f]), nd=int(nd[f])))
ps_df, dr_df, lk_df = pd.DataFrame(L_st), pd.DataFrame(L_dr), pd.DataFrame(L_lk)

# ---------- Excel ----------
F = "Arial"; HDR = PatternFill("solid", fgColor="14262E")
wb = Workbook(); ws = wb.active; ws.title = "README"
def table(name, df, cols, fmts, widths, formulas):
    """cols: list of (header, df column | None). formulas: {header: template with {r}}"""
    w = wb.create_sheet(name)
    for j,(h,_) in enumerate(cols,1):
        c = w.cell(1,j,h); c.font = Font(name=F,bold=True,color="FFFFFF",size=10); c.fill = HDR
        c.alignment = Alignment(horizontal="center",vertical="center",wrap_text=True)
        w.column_dimensions[L(j)].width = widths.get(h,14) if (widths:=WID) else 14
    w.row_dimensions[1].height = 32
    for i,row in enumerate(df.to_dict("records"),2):
        for j,(h,k) in enumerate(cols,1):
            v = formulas[h].format(r=i) if h in formulas else row[k]
            c = w.cell(i,j,v); c.font = Font(name=F,size=10)
            if h in fmts: c.number_format = fmts[h]
    w.freeze_panes = "A2"; w.auto_filter.ref = f"A1:{L(len(cols))}{len(df)+1}"
    return w
WID = {"Stage lost at":20,"Reason":38,"Factor":36,"Study mode":14,"Intake":11,"Faculty":32,"Programme":66,"Level":14,"Team":26,"Rep":18,"Channel":18,"Month":11}
INT_, PCT, RM = "#,##0", "0.0%", '"RM "#,##0'
d = enrol
table("Enrolment", d, [("Intake","intake"),("Year","year"),("Faculty","faculty"),("Programme","programme"),("Level","level"),("Study mode","mode"),
  ("Applications","applications"),("Offers","offers"),("Enrolled","enrolled"),("Target","target"),("International","intl"),
  ("Local",None),("First-year fee (RM)","fee"),("Tuition revenue (RM)",None),("Offer rate",None),("Offer to enrolment",None),("Target achievement",None)],
  {"Applications":INT_,"Offers":INT_,"Enrolled":INT_,"Target":INT_,"First-year fee (RM)":RM,"Tuition revenue (RM)":RM,"Offer rate":PCT,"Offer to enrolment":PCT,"Target achievement":PCT},
  WID, {"Local":"=I{r}-K{r}","Tuition revenue (RM)":"=I{r}*M{r}","Offer rate":"=IFERROR(H{r}/G{r},0)","Offer to enrolment":"=IFERROR(I{r}/H{r},0)","Target achievement":"=IFERROR(I{r}/J{r},0)"})
s = sales.copy(); s["date"] = pd.to_datetime(s.month+"-01").dt.date
w = table("Sales_Individual", s, [("Month","date"),("Year",None),("Team","team"),("Rep","rep"),("Leads","leads"),("Qualified leads","qualified"),
  ("Applications","applications"),("Enrolments","enrolments"),("Target enrolments","target"),("Meetings","meetings"),("Avg response (hrs)","resp"),
  ("Avg programme value (RM)","value"),("Revenue closed (RM)",None),("Lead to enrolment",None),("Target achievement",None)],
  {"Month":"mmm yyyy","Revenue closed (RM)":RM,"Avg programme value (RM)":RM,"Lead to enrolment":PCT,"Target achievement":PCT,"Leads":INT_},
  WID, {"Year":"=YEAR(A{r})","Revenue closed (RM)":"=H{r}*L{r}","Lead to enrolment":"=IFERROR(H{r}/E{r},0)","Target achievement":"=IFERROR(H{r}/I{r},0)"})
c = chan.copy(); c["date"] = pd.to_datetime(c.month+"-01").dt.date
table("Marketing_Channels", c, [("Month","date"),("Year",None),("Channel","channel"),("Spend (RM)","spend"),("Impressions","impressions"),("Clicks","clicks"),
  ("Leads","leads"),("Applications","applications"),("Enrolments","enrolments"),("Avg programme value (RM)","value"),("Revenue (RM)",None),
  ("CTR",None),("Cost per lead (RM)",None),("Cost per enrolment (RM)",None),("ROAS (x)",None)],
  {"Month":"mmm yyyy","Spend (RM)":RM,"Impressions":INT_,"Clicks":INT_,"Avg programme value (RM)":RM,"Revenue (RM)":RM,"CTR":PCT,"Cost per lead (RM)":'"RM "#,##0.0',"Cost per enrolment (RM)":RM,"ROAS (x)":'0.0"x"'},
  WID, {"Year":"=YEAR(A{r})","Revenue (RM)":"=I{r}*J{r}","CTR":"=IFERROR(F{r}/E{r},0)","Cost per lead (RM)":"=IFERROR(D{r}/G{r},0)","Cost per enrolment (RM)":"=IFERROR(D{r}/I{r},0)","ROAS (x)":"=IFERROR(K{r}/D{r},0)"})

rc = repchan.copy(); rc["date"] = pd.to_datetime(rc.month+"-01").dt.date
table("Sales_by_Channel", rc, [("Month","date"),("Year",None),("Team","team"),("Rep","rep"),("Channel","channel"),("Leads","leads"),("Applications","applications"),("Enrolments","enrolments"),("Lead to enrolment",None)],
  {"Month":"mmm yyyy","Leads":INT_,"Applications":INT_,"Enrolments":INT_,"Lead to enrolment":PCT}, WID, {"Year":"=YEAR(A{r})","Lead to enrolment":"=IFERROR(H{r}/F{r},0)"})
for _d in (ps_df, dr_df, lk_df): _d["date"] = pd.to_datetime(_d.month+"-01").dt.date
table("Pipeline_Stages", ps_df, [("Month","date"),("Year",None),("Team","team"),("Rep","rep")]+[(STAGES[i],f"s{i}") for i in range(8)]+[("Lead to enrolled",None)],
  {"Month":"mmm yyyy","Lead to enrolled":PCT}, WID, {"Year":"=YEAR(A{r})","Lead to enrolled":"=IFERROR(L{r}/E{r},0)"})
table("Drop_Reasons", dr_df, [("Month","date"),("Year","year"),("Team","team"),("Rep","rep"),("Stage lost at","stage"),("Reason","reason"),("Prospects lost","n")], {"Month":"mmm yyyy"}, WID, {})
table("Liked_Factors", lk_df, [("Month","date"),("Year","year"),("Team","team"),("Rep","rep"),("Factor","factor"),("Mentions - enrolled","ne"),("Mentions - dropped","nd")], {"Month":"mmm yyyy"}, WID, {})
def hdr(w,row,labels):
    for j,h in enumerate(labels,1):
        x = w.cell(row,j,h); x.font = Font(name=F,bold=True,color="FFFFFF",size=10); x.fill = HDR; x.alignment = Alignment(horizontal="center",wrap_text=True)
n = len(sales)+1
# Team summary (formula-driven, year input in B2)
t = wb.create_sheet("Sales_Team"); t["A1"] = "Team performance (year to date)"; t["A1"].font = Font(name=F,bold=True,size=13)
t["A2"] = "Year (edit)"; t["B2"] = 2026; t["B2"].font = Font(name=F,color="0000FF",bold=True); t["B2"].fill = PatternFill("solid",fgColor="FFFF00")
t["A2"].font = Font(name=F,size=10)
hdr(t,4,["Team","Leads","Qualified leads","Applications","Enrolments","Target","Achievement","Revenue (RM)","Lead to enrolment"])
S = "Sales_Individual"
for i,team in enumerate(TEAMS,5):
    t.cell(i,1,team)
    for col,src in zip("BCDEF","EFGHI"):
        t[f"{col}{i}"] = f"=SUMIFS({S}!${src}$2:${src}${n},{S}!$C$2:$C${n},$A{i},{S}!$B$2:$B${n},$B$2)"
    t[f"G{i}"] = f"=IFERROR(E{i}/F{i},0)"; t[f"H{i}"] = f"=SUMIFS({S}!$M$2:$M${n},{S}!$C$2:$C${n},$A{i},{S}!$B$2:$B${n},$B$2)"; t[f"I{i}"] = f"=IFERROR(E{i}/B{i},0)"
t["A9"] = "All teams"
for col in "BCDEFH": t[f"{col}9"] = f"=SUM({col}5:{col}8)"
t["G9"] = "=IFERROR(E9/F9,0)"; t["I9"] = "=IFERROR(E9/B9,0)"
for r in range(5,10):
    for col in "BCDEF": t[f"{col}{r}"].number_format = INT_
    t[f"G{r}"].number_format = PCT; t[f"I{r}"].number_format = PCT; t[f"H{r}"].number_format = RM
    for col in "ABCDEFGHI": t[f"{col}{r}"].font = Font(name=F,size=10,bold=(r==9))
t.column_dimensions["A"].width = 28
for col in "BCDEFGHI": t.column_dimensions[col].width = 16
# Rep leaderboard
r_ = wb.create_sheet("Rep_Summary"); r_["A1"] = "Individual leaderboard (year set in Sales_Team!B2)"; r_["A1"].font = Font(name=F,bold=True,size=13)
hdr(r_,3,["Rep","Team","Enrolments","Target","Achievement","Revenue (RM)","Lead to enrolment","Avg response (hrs)","Rank"])
i = 4
for team,(_,_,reps) in TEAMS.items():
    for rep in reps:
        r_.cell(i,1,rep); r_.cell(i,2,team)
        y = f"{S}!$B$2:$B${n},Sales_Team!$B$2"; k = f"{S}!$D$2:$D${n},$A{i}"
        r_[f"C{i}"] = f"=SUMIFS({S}!$H$2:$H${n},{k},{y})"; r_[f"D{i}"] = f"=SUMIFS({S}!$I$2:$I${n},{k},{y})"
        r_[f"E{i}"] = f"=IFERROR(C{i}/D{i},0)"; r_[f"F{i}"] = f"=SUMIFS({S}!$M$2:$M${n},{k},{y})"
        r_[f"G{i}"] = f"=IFERROR(C{i}/SUMIFS({S}!$E$2:$E${n},{k},{y}),0)"; r_[f"H{i}"] = f"=AVERAGEIFS({S}!$K$2:$K${n},{k},{y})"
        r_[f"I{i}"] = f"=RANK(E{i},$E$4:$E$19)"
        for col,fm in zip("CDEFGH",[INT_,INT_,PCT,RM,PCT,"0.0"]): r_[f"{col}{i}"].number_format = fm
        for col in "ABCDEFGHI": r_[f"{col}{i}"].font = Font(name=F,size=10)
        i += 1
for col,wd in zip("ABCDEFGHI",[18,28,13,11,13,16,16,16,8]): r_.column_dimensions[col].width = wd
# Rep x channel matrix (enrolments, year set in Sales_Team!B2)
from openpyxl.formatting.rule import ColorScaleRule
mx = wb.create_sheet("Rep_Channel_Matrix"); mx["A1"] = "Enrolments by rep and channel (year set in Sales_Team!B2)"; mx["A1"].font = Font(name=F,bold=True,size=13)
hdr(mx,3,["Rep","Team"]+names+["Total"]); nrc = len(repchan)+1; SC_ = "Sales_by_Channel"
i = 4
for team,(_,_,reps) in TEAMS.items():
    for rep in reps:
        mx.cell(i,1,rep); mx.cell(i,2,team)
        for j,c in enumerate(names,3):
            mx.cell(i,j,f"=SUMIFS({SC_}!$H$2:$H${nrc},{SC_}!$D$2:$D${nrc},$A{i},{SC_}!$E$2:$E${nrc},{L(j)}$3,{SC_}!$B$2:$B${nrc},Sales_Team!$B$2)").number_format = INT_
        mx.cell(i,3+len(names),f"=SUM(C{i}:{L(2+len(names))}{i})").number_format = INT_
        for j in range(1,4+len(names)): mx.cell(i,j).font = Font(name=F,size=10)
        i += 1
mx.conditional_formatting.add(f"C4:{L(2+len(names))}19", ColorScaleRule(start_type="min",start_color="FFFFFF",end_type="max",end_color="3FA89B"))
mx.column_dimensions["A"].width = 18; mx.column_dimensions["B"].width = 28
for j in range(3,4+len(names)): mx.column_dimensions[L(j)].width = 15
mx.row_dimensions[3].height = 44; mx.freeze_panes = "C4"
# Rep x stage matrix (step conversion, year set in Sales_Team!B2)
sm = wb.create_sheet("Rep_Stage_Matrix"); sm["A1"] = "Step conversion by rep and stage (year set in Sales_Team!B2)"; sm["A1"].font = Font(name=F,bold=True,size=13)
hdr(sm,3,["Rep","Team"]+TRANS+["Lead to enrolled"]); PSn = len(ps_df)+1; SC2 = "EFGHIJKL"; i = 4
for team,(_,_,reps_) in TEAMS.items():
    for rep in reps_:
        sm.cell(i,1,rep); sm.cell(i,2,team)
        Sx = lambda c: f"SUMIFS(Pipeline_Stages!${c}$2:${c}${PSn},Pipeline_Stages!$D$2:$D${PSn},$A{i},Pipeline_Stages!$B$2:$B${PSn},Sales_Team!$B$2)"
        for j in range(7): sm.cell(i,3+j,f"=IFERROR({Sx(SC2[j+1])}/{Sx(SC2[j])},0)").number_format = PCT
        sm.cell(i,10,f"=IFERROR({Sx('L')}/{Sx('E')},0)").number_format = PCT
        for j in range(1,11): sm.cell(i,j).font = Font(name=F,size=10)
        i += 1
for j in range(3,11): sm.conditional_formatting.add(f"{L(j)}4:{L(j)}19", ColorScaleRule(start_type="min",start_color="F4C7B8",mid_type="percentile",mid_value=50,mid_color="FFFFFF",end_type="max",end_color="A9D8B8"))
sm.column_dimensions["A"].width = 18; sm.column_dimensions["B"].width = 28
for j in range(3,11): sm.column_dimensions[L(j)].width = 17
sm.row_dimensions[3].height = 44; sm.freeze_panes = "C4"
# README
rows = ["Help University - synthetic analytics data","",
 "All figures are SYNTHETIC (randomly generated, seed 2026) for demonstration. They do not describe real Help University results.","",
 "Dataset 1 - Programme enrolment: sheet Enrolment (55 programmes (names from the HELP University programme list) across Pre-University, Certificate, Diploma, Degree, Master's, Doctorate and Professional levels; study mode On-campus or Online (ODL = Open & Distance Learning); all numbers synthetic; intakes Jan/May/Sep 2024-2026).",
 "Dataset 2 - Sales & marketing performance: Sales_Individual (16 reps, monthly Jan 2025-Oct 2026), Sales_Team and Rep_Summary (group and individual views),",
 "   Sales_by_Channel (rep x channel x month) and Rep_Channel_Matrix (heatmap of which rep wins in each channel),",
 "Pipeline: Pipeline_Stages (Leads > Contacted > Qualified > Counselling > Campus visit > Applied > Offer > Enrolled per rep and month; Leads, Qualified, Applied and Enrolled reconcile to Sales_Individual), Drop_Reasons (why prospects were lost, by stage and rep), Liked_Factors (what enrolled and dropped prospects like about us) and Rep_Stage_Matrix (step conversion heatmap).",
 "   Marketing_Channels (9 channels incl. Google Ads, RedNote, organic search and AI, monthly; leads, applications and enrolments reconcile to the Sales_Individual totals).","",
 "Formulas: rates, revenue, achievement, CAC and ROAS are live formulas. Change the year in Sales_Team!B2 (yellow cell) to refresh Sales_Team and Rep_Summary.",
 "Assumptions: fees are first-year tuition in RM; revenue = enrolments x fee (or avg programme value). Targets and values are invented inputs."]
for i,tx in enumerate(rows,1):
    ws.cell(i,1,tx).font = Font(name=F,size=13 if i==1 else 10,bold=(i==1))
ws.column_dimensions["A"].width = 130
wb.save(os.path.join(ROOT,"data","HELP_University_Synthetic_Data.xlsx"))

# ---------- data.js for the dashboard ----------
js = {"enrol": enrol.to_dict("records"), "sales": sales.to_dict("records"), "channels": chan.to_dict("records"), "repchan": repchan.to_dict("records"),
      "pipe": {"dims": {"months": [str(p) for p in months], "reps": [list(x) for x in reps_list], "reasons": REASONS, "factors": FACTORS}, "stages": P_st, "drops": P_dr, "likes": P_lk}}
open(os.path.join(ROOT,"data.js"),"w").write("window.DATA = "+json.dumps(js,separators=(",",":"))+";\n")
print("ok", len(enrol), len(sales), len(chan))
