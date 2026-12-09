#!/usr/bin/env python3
"""Add slide transitions and staggered entrance animations to a pptxgenjs deck.

Usage: animate.py deck.pptx anim.json
anim.json: {"<slide number>": [[object names of group 1], [group 2], ...]}
Each group fades in and rises a little; groups start one after another automatically.
"""
import html
import json
import os
import re
import shutil
import sys
import tempfile
import zipfile

deck, spec_path = sys.argv[1], sys.argv[2]
spec = json.load(open(spec_path, encoding="utf-8"))

FIRST_DELAY = 350      # ms after the slide appears
STEP = 230             # ms between groups
DUR = 650              # ms per element


def effect(ids, spid, delay, first, is_shape):
    n = lambda: str(next(ids))
    tgt = f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
    grp = ' grpId="0"' if is_shape else ""
    node = "afterEffect" if first else "withEffect"
    same = '<p:tavLst><p:tav tm="0"><p:val><p:strVal val="{a}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{b}"/></p:val></p:tav></p:tavLst>'
    return (
        f'<p:par><p:cTn id="{n()}" presetID="42" presetClass="entr" presetSubtype="0" fill="hold"{grp} nodeType="{node}">'
        f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
        f'<p:set><p:cBhvr><p:cTn id="{n()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt}'
        '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
        f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{n()}" dur="{DUR}"/>{tgt}</p:cBhvr></p:animEffect>'
        f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{n()}" dur="{DUR}" fill="hold"/>{tgt}'
        '<p:attrNameLst><p:attrName>ppt_x</p:attrName></p:attrNameLst></p:cBhvr>' + same.format(a="#ppt_x", b="#ppt_x") + '</p:anim>'
        f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{n()}" dur="{DUR}" decel="100000" fill="hold"/>{tgt}'
        '<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr>' + same.format(a="#ppt_y+.05", b="#ppt_y") + '</p:anim>'
        '</p:childTnLst></p:cTn></p:par>'
    )


def timing(groups, shapes):
    """groups: list of lists of (spid, is_shape)."""
    ids = iter(range(3, 100000))
    outer, inner = next(ids), next(ids)          # 3, 4
    effects, first = [], True
    for gi, grp in enumerate(groups):
        for spid, is_shape in grp:
            effects.append(effect(ids, spid, FIRST_DELAY + gi * STEP if not first else FIRST_DELAY, first, is_shape))
            first = False
    bld = "".join(f'<p:bldP spid="{spid}" grpId="0" animBg="1"/>' for spid in shapes)
    return (
        '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
        '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
        f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
        f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + "".join(effects) +
        '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
        '</p:childTnLst></p:cTn>'
        '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
        '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
        '</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>'
        + (f'<p:bldLst>{bld}</p:bldLst>' if bld else '') + '</p:timing>'
    )


TRANSITION = '<p:transition spd="med"><p:fade/></p:transition>'

work = tempfile.mkdtemp(prefix="deck-")
with zipfile.ZipFile(deck) as z:
    names = z.namelist()
    z.extractall(work)

report = []
for name in sorted(n for n in names if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)):
    no = re.search(r"slide(\d+)\.xml", name).group(1)
    p = os.path.join(work, name)
    xml = open(p, encoding="utf-8").read()
    if "<p:timing" in xml or "<p:transition" in xml:
        raise SystemExit(f"{name} already has timing or a transition")
    # object name -> (id, is_shape)
    found = {}
    for m in re.finditer(r'<p:cNvPr id="(\d+)" name="([^"]*)"', xml):
        kind = max(("sp", xml.rfind("<p:sp>", 0, m.start())), ("pic", xml.rfind("<p:pic>", 0, m.start())), key=lambda t: t[1])[0]
        found[html.unescape(m.group(2))] = (m.group(1), kind == "sp")
    groups, shapes = [], []
    for grp in spec.get(no, []):
        resolved = []
        for nm in grp:
            if nm not in found:
                raise SystemExit(f"slide {no}: object {nm!r} not found; have {sorted(found)}")
            resolved.append(found[nm])
            if found[nm][1]:
                shapes.append(found[nm][0])
        groups.append(resolved)
    extra = TRANSITION + (timing(groups, shapes) if groups else "")
    if "<p:extLst>" in xml and xml.rfind("<p:extLst>") > xml.rfind("</p:cSld>"):
        i = xml.rfind("<p:extLst>")
    else:
        i = xml.rfind("</p:sld>")
    open(p, "w", encoding="utf-8").write(xml[:i] + extra + xml[i:])
    report.append(f"slide {no}: {sum(len(g) for g in groups)} objects in {len(groups)} groups")

tmp = deck + ".tmp"
with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
    # [Content_Types].xml first, original order otherwise
    for n in names:
        full = os.path.join(work, n)
        if os.path.isdir(full):
            continue
        z.write(full, n)
os.replace(tmp, deck)
shutil.rmtree(work)
print("\n".join(report))
