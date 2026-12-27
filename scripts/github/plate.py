"""Real terminal output as an animated plate. plate.py out.gif TITLE "subtitle" cmd1 out1.txt [cmd2 out2.txt ...]"""
import glob, os, re, sys
from PIL import Image, ImageDraw, ImageFont
INK, GREY, PALE, RED = (17,17,17), (85,85,85), (196,196,196), (214,39,40)
COL = {31:RED, 91:RED, 32:(0,120,60), 92:(0,120,60), 33:(190,110,0), 93:(190,110,0), 34:(0,60,190), 94:(0,60,190),
       35:(120,40,150), 95:(120,40,150), 36:(0,120,150), 96:(0,120,150), 90:GREY}
HEROS = glob.glob(os.path.expanduser('~/Projects/Pendule simple/src/pendule_simple/polices/*eros*egular*'))[0]
W, PAD, FS, LH = 1000, 36, 15, 21
mono = ImageFont.truetype('/usr/share/fonts/TTF/JetBrainsMonoNLNerdFont-Regular.ttf', FS)
head, small = ImageFont.truetype(HEROS, 25), ImageFont.truetype(HEROS, 15)
CW = mono.getlength('M'); COLS = int((W-2*PAD)/CW)
def spans(line):
    "[(char, colour)] from a line with ANSI colours, cut at the page width"
    out, c = [], INK
    for esc, ch in re.findall(r'\x1b\[([0-9;?]*[A-Za-z])|(.)', line):
        if ch: out.append((ch, c)); continue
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
def page(title, sub, rows, H):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    y = PAD
    for r in rows:
        x = PAD; run = ''; col = None
        for ch, c in r + [('', None)]:
            if c != col:
                if run: d.text((x, y), run, font=mono, fill=col); x += CW*len(run)
                run, col = '', c
            run += ch
        y += LH
    d.line((PAD, H-78, W-PAD, H-78), fill=PALE)
    x = PAD
    for ch in title.upper(): d.text((x, H-64), ch, font=head, fill=INK); x += head.getlength(ch)+3.5
    d.text((PAD, H-31), sub, font=small, fill=GREY)
    return im
def main():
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
