import re
from PIL import Image, ImageDraw, ImageFont

src = open('/home/user/thesis-lab/src/lab/molecule.js').read()
body = src[src.index('export const ATOMS = {'):src.index('export const BONDS')]
A = {}
for m in re.finditer(r"(\w+):\s*\{\s*e:'(\w)',\s*p:\[\s*([-\d.]+),\s*([-\d.]+)\],\s*f:\s*(\d+),\s*r:\s*([\d.]+)", body):
    k, e, x, y, f, r = m.groups()
    A[k] = dict(e=e, x=float(x), y=float(y), f=int(f), r=float(r))
bb = src[src.index('export const BONDS'):src.index('export const PARTS')]
B = [(a, b, int(o)) for a, b, o in re.findall(r"\['(\w+)','(\w+)',(\d)\]", bb)]

# stage -> (colour, title, [(code, floors, room, detail)])
S = [
 (1,(201,74,54),'STAGE 1 \u2014 MATERIALS',[('C4','Reception, goods-in, weighing','Deliveries and certificates. Identity and purity of the drug and of gellan, DDM, mannitol as received. It IS the main entrance: materials arrive at the door.')]),
 (2,(146,84,172),'STAGE 2 \u2014 QUALITY BY DESIGN',[('N1','The atrium','QTPP, critical quality attributes, Ishikawa then FMEA, the design space. GATES 1, 2 and 3 are on its stair: QbD sets the criteria, a gate is a decision against them.')]),
 (3,(0,131,143),'STAGE 3 \u2014 UV AND CALIBRATION',[('C3a','The south fusion tower','Method dossier, standards to 15 aliquots, the curve and its r\u00b2, accuracy, precision, LOD and LOQ. HPLC on the upper floors \u2014 UV alone is not stability-indicating.')]),
 (4,(46,125,50),'STAGE 4 \u2014 PREFORMULATION',[
    ('C7','The polymer','Gellan hydration ladder, 0.1 to 1.0% w/v in ten steps. SNF gelation across the ladder, every time point to one hour. The matrix: gellan with DDM and mannitol.'),
    ('C6','The drug','Sumatriptan concentration. pH profile, and the partition coefficient with it. Drug\u2013polymer interaction. Excipient compatibility by FTIR and DSC. Stress testing.'),
    ('C5','The product','Spray performance, LIMITED set only: priming, shot weight, low fill weight. Container compatibility. Microbial quality and preservative. Mucosal safety. The handover.')]),
 (5,(230,126,18),'STAGE 5 \u2014 DoE AND FULL CHARACTERISATION',[
    ('C2','Formulation batches','Every batch the design calls for: amounts, order of addition, hydration, handling, storage.'),
    ('C3','Evaluation','Rheology, gelation strength and time, drug content, in-vitro release, permeation.'),
    ('NB','The device laboratory','Shot weight, delivered dose, spray pattern, plume geometry, spray content uniformity. The arm that takes the proton is where a formulation becomes a dose.'),
    ('M1','The clogging bay','Priming, re-priming, hold-and-fire.'),
    ('M2','Droplet sizing','Droplet size distribution.')]),
 (6,(25,86,160),'STAGE 6 \u2014 STABILITY',[
    ('SS','The chambers','4 \u00b0C, 25 \u00b0C/60% RH, 40 \u00b0C/75% RH. On the confirmed batch, after Gate 3.'),
    ('NS','The pull-point bay','At each time point: assay by HPLC, pH, gelation, viscosity, appearance.'),
    ('O1','Imaging','Photographs at every pull, with the fixed scale bar.'),
    ('O2','Sample preparation','Dilution, filtration, labelling.'),
    ('M3','Retained samples','The shelves nothing is taken from.')]),
 (7,(104,58,142),'STAGE 7 \u2014 ANALYSIS',[('C7a','The north fusion tower','Lower: the DoE analysis \u2014 ANOVA, diagnostics, response surfaces, optimisation, desirability. Middle: pooled statistics, in-silico modelling, IVIVC. TOP FLOOR: the check room.')]),
 (8,(124,92,58),'ACROSS THE WATER \u2014 THEORY, WRITING, SUPERVISION',[
    ('K1','The library','The references, shelved.'),
    ('P1','Prior art','What has been done.'),
    ('P2','The gaps wall','The gaps, and the objectives against them.'),
    ('K2','Writing room one','Chapters one and two.'),
    ('K3','Writing room two','Chapters three to five.'),
    ('K4',"The supervisor's office",'Meetings, tasks, supervision forms, sign-off. Named by its job, never by a name.'),
    ('P3','The discussion room','Chapter readiness, the thesis spine.'),
    ('P4','Conclusions and the submissions desk','Format rules, the page budget.')]),
]
OF = {}
for st, c, t, rooms in S:
    for code, *_ in rooms: OF[code] = (st, c)
for k in ('B1','B2','S1'): OF[k] = (0,(170,176,184))

W, H = 2560, 2460
PW = 1180           # plan width on the left
img = Image.new('RGB', (W, H), (248, 249, 251)); d = ImageDraw.Draw(img)
def F(s, b=False):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
    except Exception: return ImageFont.load_default()

xs=[a['x'] for a in A.values()]; ys=[a['y'] for a in A.values()]
top, pad = 150, 70
sc = min((PW-2*pad)/(max(xs)-min(xs)), (H-top-pad)/(max(ys)-min(ys)))
cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
# y is negated: the succinate sits at the BOTTOM, as it does on the real campus
def P(a): return (PW/2 + (a['x']-cx)*sc, top + (H-top-pad)/2 - (a['y']-cy)*sc)

yw = top + (H-top-pad)/2 - (-4.3-cy)*sc
d.rectangle([20, yw-34, PW-20, yw+34], fill=(206,224,241))
d.text((PW/2, yw), 'NO BRIDGE \u2014 a salt is two separate ions', font=F(23,True), fill=(32,82,142), anchor='mm')

for a,b,o in B:
    d.line([P(A[a]),P(A[b])], fill=(179,185,193), width=13 if o==2 else 7)
for k,a in A.items():
    st,c = OF[k]; x,y = P(a); r = max(26, a['r']*sc/27)
    if st==0:
        d.ellipse([x-r*.55,y-r*.55,x+r*.55,y+r*.55], fill=(228,231,235), outline=(186,191,198), width=2); continue
    d.ellipse([x-r,y-r,x+r,y+r], fill=c, outline=(255,255,255), width=4)
    d.text((x,y-7), k, font=F(23,True), fill=(255,255,255), anchor='mm')
    d.text((x,y+14), '%df'%a['f'], font=F(15), fill=(255,255,255), anchor='mm')

d.text((PW/2, 50), 'THE SUMATRIPTAN SUCCINATE LABORATORY', font=F(40,True), fill=(18,26,38), anchor='mm')
d.text((PW/2, 95), '28 buildings, one per atom. Laid out as the seven stages of the thesis, in order.',
       font=F(23), fill=(96,106,120), anchor='mm')
d.text((PW/2, 122), 'The number under each code is how many floors it has.', font=F(19), fill=(140,148,160), anchor='mm')

# ---- the panel on the right
x0 = PW + 50; y = 60
d.line([(PW+18,40),(PW+18,H-40)], fill=(216,220,226), width=3)
for st,c,title,rooms in S:
    d.rectangle([x0, y, x0+13, y+30], fill=c)
    d.text((x0+28, y+15), title, font=F(25,True), fill=c, anchor='lm'); y += 46
    for code, room, det in rooms:
        d.text((x0+28, y), code, font=F(22,True), fill=(26,34,46), anchor='la')
        d.text((x0+100, y), room, font=F(22,True), fill=(26,34,46), anchor='la'); y += 29
        words, line = det.split(), ''
        for w in words:
            t = (line+' '+w).strip()
            if d.textlength(t, font=F(19)) > W-x0-140: d.text((x0+100,y), line, font=F(19), fill=(86,94,108), anchor='la'); y += 25; line = w
            else: line = t
        if line: d.text((x0+100,y), line, font=F(19), fill=(86,94,108), anchor='la'); y += 25
        y += 10
    y += 14

img.save('/tmp/claude-0/s/905545703542/scratchpad/campus-plan.png'); print('ok', y)
