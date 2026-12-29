"""Animated plates for the READMEs.
Real terminal output: plate.py out.gif TITLE "subtitle" cmd1 out1.txt [cmd2 out2.txt ...]
Pictures on one long sheet, the camera whips from one to the next: plate.py out.webp TITLE "caption 1" a.png ["caption 2" b.png ...]"""
import glob, os, re, sys, unicodedata
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
INK, GREY, PALE, RED = (17,17,17), (85,85,85), (196,196,196), (214,39,40)
COL = {31:RED, 91:RED, 32:(0,120,60), 92:(0,120,60), 33:(190,110,0), 93:(190,110,0), 34:(0,60,190), 94:(0,60,190),
       35:(120,40,150), 95:(120,40,150), 36:(0,120,150), 96:(0,120,150), 90:GREY}
HEROS = glob.glob(os.path.expanduser('~/Projects/Pendule simple/src/pendule_simple/polices/*eros*egular*'))[0]
W, PAD, FS, LH = 1000, 36, 15, 21
mono = ImageFont.truetype('/usr/share/fonts/TTF/JetBrainsMonoNLNerdFont-Regular.ttf', FS)
head, small = ImageFont.truetype(HEROS, 25), ImageFont.truetype(HEROS, 15)
dejavu = ImageFont.truetype('/usr/share/fonts/TTF/DejaVuSansMono.ttf', FS-1)
HAS = TTFont(mono.path).getBestCmap()
EMOJI = ImageFont.truetype('/usr/share/fonts/noto/NotoColorEmoji.ttf', 109)
CW = mono.getlength('M'); COLS = int((W-2*PAD)/CW)
def spans(line):
    "[(char, colour)] from a line with ANSI colours, cut at the page width"
    out, c = [], INK
    for esc, ch in re.findall(r'\x1b\[([0-9;?]*[A-Za-z])|(.)', line):
        if ch:
            wide = unicodedata.east_asian_width(ch) == 'W'
            if ch != '\ufe0f': out.append((ch, 'emoji' if wide else c))
            continue
        if not esc.endswith('m'): continue
        p = [int(x or 0) for x in esc[:-1].split(';')]
        if p[0] in (38, 48):
            if p[0] == 38 and p[1:2] == [2]: c = tuple(min(v, 190) if sum(p[2:5]) > 600 else v for v in p[2:5]) if sum(p[2:5]) < 690 else INK
            continue
        for x in p:
            if x == 0 or x == 39: c = INK
            elif x == 2: c = GREY
            elif x in COL: c = COL[x]
    return out[:COLS-1] + [('…', GREY)] if len(out) > COLS else out
def foot(d, title, sub, H):
    d.line((PAD, H-78, W-PAD, H-78), fill=PALE)
    x = PAD
    for ch in title.upper(): d.text((x, H-64), ch, font=head, fill=INK); x += head.getlength(ch)+3.5
    d.text((PAD, H-31), sub, font=small, fill=GREY)
def pictures(out, title, *rest):
    caps, names = rest[::2], rest[1::2]
    assert not re.search('[—–:(]', title+''.join(caps)), 'captions are plain sentences'
    ims = [Image.open(n).convert('RGBA') for n in names]
    BOX = min(600, max(round(i.height*min(1, (W-2*PAD)/i.width)) for i in ims)); H = PAD+BOX+20+78
    sheet = Image.new('RGB', (W*(len(ims)+1), H), 'white'); d = ImageDraw.Draw(sheet)
    for k, i in enumerate(ims+ims[:1]):
        r = min(1, (W-2*PAD)/i.width, BOX/i.height); i = i.resize((round(i.width*r), round(i.height*r)), Image.LANCZOS)
        x, y = W*k+(W-i.width)//2, PAD+(BOX-i.height)//2
        sheet.paste(i, (x, y), i); d.rectangle((x-1, y-1, x+i.width, y+i.height), outline=PALE)
    arr = np.asarray(sheet)
    ease = lambda u: u**3*(6*u*u-15*u+10)
    fr, ms = [], []
    def add(x, cap, t, blur=()):
        n = np.zeros((H, W, 3), 'uint32')
        for v in blur or [x]: n += arr[:, round(v):round(v)+W]
        f = Image.fromarray((n//len(blur or [x])).astype('uint8')); d = ImageDraw.Draw(f)
        d.rectangle((0, H-78, W, H), fill='white'); foot(d, title, cap, H); fr.append(f); ms.append(t)
    for k, cap in enumerate(caps):
        add(W*k, cap, 3200)
        if len(ims) > 1:
            for j in range(1, 9): add(0, caps[(k+1) % len(caps)][:round(j/8*200)], 50, [W*(k+ease(min(1, max(0, (j+b/40)/9)))) for b in range(-16, 17)])
    fr[0].save(out, save_all=True, append_images=fr[1:], duration=ms, loop=0, quality=78, method=2)
    print(out, len(fr), 'frames', W, H, os.path.getsize(out)//1024, 'KB')
def page(title, sub, rows, H):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    y = PAD
    for r in rows:
        x = PAD; run = ''; col = None
        for ch, c in r + [('', None)]:
            if c != col:
                if run and col == 'emoji':
                    e = Image.new('RGBA', (136, 128)); ImageDraw.Draw(e).text((0, 0), run, font=EMOJI, embedded_color=True)
                    e = e.resize((18, 17), Image.LANCZOS); im.paste(e, (round(x), y+2), e); x += 2*CW
                elif run:
                    for n, a in enumerate(run):  # the star and a few signs are only in DejaVu
                        if a != ' ': d.text((x+CW*n, y), a, font=mono if ord(a) in HAS else dejavu, fill=col)
                    x += CW*len(run)
                run, col = '', c
            run += ch
        y += LH
    foot(d, title, sub, H)
    return im
def main():
    if sys.argv[4].lower().endswith(('.png', '.jpg', '.webp')): return pictures(*sys.argv[1:])
    out, title, sub, *rest = sys.argv[1:]
    assert not re.search('[—–]', title+sub), 'no dashes in captions'
    shots = [(rest[i], open(rest[i+1], errors='replace').read().replace('\r','').expandtabs(4).rstrip('\n').split('\n')) for i in range(0, len(rest), 2)]
    MAX = 30; H = PAD + LH*(min(MAX, max(len(t) for _, t in shots))+2) + 92
    fr, ms = [], []
    def add(rows, t): fr.append(page(title, sub, rows[-(MAX+2):], H)); ms.append(t)
    for cmd, text in shots:
        text = [spans(l) for l in text[:60]]
        p = lambda k: [('$', RED), (' ', INK)] + [(c, INK) for c in cmd[:k]] + ([('▌', INK)] if k < len(cmd) else [])
        step = max(2, len(cmd)//14)
        for k in range(0, len(cmd), step): add([p(k)], 60)
        add([p(len(cmd))], 350)
        n = max(1, len(text)//12)
        for k in range(n, len(text)+n, n): add([p(len(cmd)), []] + text[:k], 70)
        ms[-1] = 3200
    pal = page(title, sub, [r for _, t in shots for r in map(spans, t[:30])][:MAX+2], H).quantize(48, dither=0)
    q = [f.quantize(palette=pal, dither=0) for f in fr]
    q[0].save(out, save_all=True, append_images=q[1:], duration=ms, loop=0, optimize=True, disposal=1)
    fr[-1].save(out.rsplit('.',1)[0]+'.png', optimize=True)
    print(out, len(fr), 'frames', W, H)
main()
