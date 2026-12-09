#!/usr/bin/env python3
"""Add slide transitions and a choreographed entrance to every object of a pptxgenjs deck.

Usage: animate.py deck.pptx anim.json
anim.json: {"<slide number>": [{"fx": "rise|fade|wipe|zoom", "names": [object names], "at": ms}, ...]}
Names "@title" and "@body" stand for the slide's title and text placeholders.
Everything starts automatically when the slide appears (no clicks). The script refuses to
write a deck in which some object of a slide has no entrance, so no slide is left half-animated.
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

VIS = ('<p:set><p:cBhvr><p:cTn id="{i}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{t}'
       '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
FADE = '<p:animEffect transition="in" filter="{f}"><p:cBhvr><p:cTn id="{i}" dur="{d}"/>{t}</p:cBhvr></p:animEffect>'
ANIM = ('<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{i}" dur="{d}" decel="100000" fill="hold"/>{t}'
        '<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>'
        '<p:tav tm="0"><p:val><p:strVal val="{a}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{b}"/></p:val></p:tav>'
        '</p:tavLst></p:anim>')

# effect -> (presetID, presetSubtype, duration ms)
FX = {"fade": (10, 0, 600), "wipe": (22, 8, 550), "rise": (42, 0, 700), "zoom": (53, 16, 750)}


def effect(ids, fx, spid, delay, first, is_shape):
    n = lambda: str(next(ids))
    t = f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
    preset, sub, d = FX[fx]
    grp = ' grpId="0"' if is_shape else ''
    node = "afterEffect" if first else "withEffect"
    head = (f'<p:par><p:cTn id="{n()}" presetID="{preset}" presetClass="entr" presetSubtype="{sub}" fill="hold"{grp} nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>')
    kids = VIS.format(i=n(), t=t)
    if fx == "fade":
        kids += FADE.format(i=n(), d=d, t=t, f="fade")
    elif fx == "wipe":
        kids += FADE.format(i=n(), d=d, t=t, f="wipe(left)")
    elif fx == "rise":
        kids += FADE.format(i=n(), d=d, t=t, f="fade")
        kids += ANIM.format(i=n(), d=d, t=t, attr="ppt_x", a="#ppt_x", b="#ppt_x")
        kids += ANIM.format(i=n(), d=d, t=t, attr="ppt_y", a="#ppt_y+.06", b="#ppt_y")
    elif fx == "zoom":
        kids += ANIM.format(i=n(), d=d, t=t, attr="ppt_w", a="#ppt_w*0.86", b="#ppt_w")
        kids += ANIM.format(i=n(), d=d, t=t, attr="ppt_h", a="#ppt_h*0.86", b="#ppt_h")
        kids += FADE.format(i=n(), d=d, t=t, f="fade")
    return head + kids + '</p:childTnLst></p:cTn></p:par>'


def timing(cues):
    """cues: list of (fx, at, [(spid, is_shape, has_text)])."""
    ids = iter(range(3, 100000))
    outer, inner = next(ids), next(ids)
    effects, bld, first = [], [], True
    for fx, at, objs in cues:
        for spid, is_shape, has_text in objs:
            effects.append(effect(ids, fx, spid, at, first, is_shape))
            first = False
            if is_shape:
                bg = '' if has_text else ' animBg="1"'
                bld.append(f'<p:bldP spid="{spid}" grpId="0"{bg}/>')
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
        + (f'<p:bldLst>{"".join(bld)}</p:bldLst>' if bld else '') + '</p:timing>'
    )


TRANSITION = '<p:transition spd="med"><p:fade/></p:transition>'

work = tempfile.mkdtemp(prefix="deck-")
with zipfile.ZipFile(deck) as z:
    names = z.namelist()
    z.extractall(work)

report = []
for name in sorted((n for n in names if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)), key=lambda n: int(re.search(r"\d+", n).group())):
    no = re.search(r"slide(\d+)\.xml", name).group(1)
    p = os.path.join(work, name)
    xml = open(p, encoding="utf-8").read()
    if "<p:timing" in xml or "<p:transition" in xml:
        raise SystemExit(f"{name} already has timing or a transition")
    # every drawable object of the slide: key -> (id, is_shape, has_text)
    found, order = {}, []
    for m in re.finditer(r"<p:(sp|pic)>.*?</p:\1>", xml, re.S):
        block, kind = m.group(0), m.group(1)
        c = re.search(r'<p:cNvPr id="(\d+)" name="([^"]*)"', block)
        ph = re.search(r'<p:ph\b[^>]*?type="(\w+)"', block, re.S)
        if ph and ph.group(1) in ("sldNum", "ftr", "dt"):
            continue                                  # page furniture stays put, like the logo on the layout
        key = "@" + ph.group(1) if ph else html.unescape(c.group(2))
        if key in found:
            raise SystemExit(f"slide {no}: two objects are called {key!r}")
        found[key] = (c.group(1), kind == "sp", "<a:t>" in block)
        order.append(key)
    cues, used = [], set()
    for cue in spec.get(no, []):
        objs = []
        for nm in cue["names"]:
            if nm not in found:
                raise SystemExit(f"slide {no}: object {nm!r} not found; have {order}")
            if nm in used:
                raise SystemExit(f"slide {no}: object {nm!r} is animated twice")
            used.add(nm)
            objs.append(found[nm])
        cues.append((cue["fx"], int(cue["at"]), objs))
    missing = [k for k in order if k not in used]
    if missing:
        raise SystemExit(f"slide {no}: no entrance for {missing}")
    extra = TRANSITION + timing(cues)
    i = xml.rfind("<p:extLst>") if "<p:extLst>" in xml and xml.rfind("<p:extLst>") > xml.rfind("</p:cSld>") else xml.rfind("</p:sld>")
    open(p, "w", encoding="utf-8").write(xml[:i] + extra + xml[i:])
    last = max(at + FX[fx][2] for fx, at, _ in cues)
    report.append(f"slide {no}: {len(used)}/{len(order)} objects, {len(cues)} cues, done after {last / 1000:.1f} s")

# pptxgenjs writes the local file path of a layout picture into its description; drop it
for n in names:
    if re.fullmatch(r"ppt/slide(Layouts|Masters)/[^/]+\.xml", n):
        fp = os.path.join(work, n)
        x = open(fp, encoding="utf-8").read()
        y = re.sub(r' descr="/[^"]*"', ' descr=""', x)
        if y != x:
            open(fp, "w", encoding="utf-8").write(y)

tmp = deck + ".tmp"
with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
    for n in names:
        full = os.path.join(work, n)
        if os.path.isdir(full):
            continue
        z.write(full, n)
os.replace(tmp, deck)
shutil.rmtree(work)
print("\n".join(report))
