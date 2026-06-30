# -*- coding: utf-8 -*-
"""Apply review fixes 1-5 + insert process-flow diagram into the BAH2026 deck."""
import copy
from pptx import Presentation
from pptx.util import Inches
from pptx.oxml.ns import qn

SRC = r"C:\Users\NEHA\Downloads\[Pub] ISRO BAH 2026 _ Idea Submission Template (1) (1).pptx"
OUT = r"C:\Users\NEHA\Downloads\BAH2026 Idea Submission - TransitSight (UPDATED).pptx"
FLOW = r"C:\Users\NEHA\tutorial\antariksh\flow_diagram.png"

prs = Presentation(SRC)
S = prs.slides

def set_single_run(p, text):
    """Keep paragraph's first run (and its formatting), set text, drop the rest."""
    runs = p.runs
    runs[0].text = text
    for r in runs[1:]:
        r._r.getparent().remove(r._r)

def remove_para(p):
    p._p.getparent().remove(p._p)

# ---------------- SLIDE 3 : fixes #1 (class count), #4 (density), #5 (<0.1%) ----------------
s3 = S[2]
problem_box = s3.shapes[1]      # challenges + traditional approaches
intro_box   = s3.shapes[4]      # TransitSight headline description

# Fix #5: <1%  ->  <0.1%
for p in problem_box.text_frame.paragraphs:
    for r in p.runs:
        if "<1%" in r.text:
            r.text = r.text.replace("<1%", "<0.1%")

# Fix #4: condense the 4-bullet "Traditional approaches" list into 2 tighter bullets
pp = problem_box.text_frame.paragraphs
set_single_run(pp[11], "Detect transit-like signals only, with many false positives.")
set_single_run(pp[12], "Need manual validation; no comprehensive confidence estimate.")
remove_para(pp[14])
remove_para(pp[13])

# Fix #1 + #4: in the headline description, add the 2 missing classes and trim wordiness
for p in intro_box.text_frame.paragraphs:
    for r in p.runs:
        if "end-to-end pipeline that takes a star" in r.text:
            r.text = " is an end-to-end pipeline that removes noise, detects periodic dips, "
        if r.text.strip().lower() == ", or" or r.text == ", or ":
            r.text = ", a blend, a variable star, or "

# ---------------- SLIDE 4 : fix #3 (honest CNN / training note) ----------------
s4 = S[3]
feat = s4.shapes[1]
fp = feat.text_frame.paragraphs
for p in fp:
    if p.runs and "Random Forest + 1D CNN" in p.runs[0].text:
        set_single_run(p, "Ensemble Model: Random Forest (+ 1D CNN as a finale stretch goal)")
    if p.runs and p.runs[0].text.startswith("Explainable and robust"):
        set_single_run(p, "Explainable predictions; trained on synthetic now, curated TESS data in finale")

# ---------------- SLIDE 5 : insert the process-flow diagram ----------------
s5 = S[4]
pic_w = Inches(9.2)
left = Inches((10.0 - 9.2) / 2.0)
top = Inches(1.55)
s5.shapes.add_picture(FLOW, left, top, width=pic_w)

# ---------------- SLIDE 8 : fix #2 (regroup tech stack: Core vs Scaling) ----------------
s8 = S[7]
tech = s8.shapes[2]
paras = list(tech.text_frame.paragraphs)
# index map from inspection: 0 Frontend,2 Backend,4 AI/ML,6 Astronomy,7 BATMAN,
# 9 DataProc,11 Database,13 Storage,15 Background,17 Deployment,19 Cloud,21 Monitoring,23 CI/CD
P = {i: paras[i]._p for i in range(len(paras))}

def make_header(template_p, text):
    new = copy.deepcopy(template_p)            # clone a bold label paragraph
    # drop all runs but the first, keep its (bold) formatting
    runs = new.findall(qn("a:r"))
    for r in runs[1:]:
        new.remove(r)
    t = new.find(qn("a:r")).find(qn("a:t"))
    t.text = text
    return new

core_hdr = make_header(P[0], "CORE — Astronomy & Machine Learning (the actual solution):")
scale_hdr = make_header(P[0], "APP & SCALING (production / future):")
spacer = copy.deepcopy(P[1])                   # an existing empty paragraph

new_order = [
    core_hdr, P[4], P[6], P[7], P[9],
    spacer,
    scale_hdr, P[0], P[2], P[11], P[13], P[15], P[17], P[19], P[21], P[23],
]

txBody = tech.text_frame._txBody
for p in txBody.findall(qn("a:p")):            # detach every existing paragraph
    txBody.remove(p)
for p in new_order:                            # re-attach in the new grouped order
    txBody.append(p)

prs.save(OUT)
print("SAVED:", OUT)
