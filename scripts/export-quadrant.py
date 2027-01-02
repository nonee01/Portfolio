"""Exports the Quadrant bench for pack-models.mjs: CAD parts, the KiCad board, and the loop the current takes.
Usage: python3 scripts/export-quadrant.py <quadrant project dir> <out.json>      (run its cad/build.sh first)"""
import json, os, struct, subprocess, sys, tempfile
import numpy as np

src, out = sys.argv[1:3]
BX, EDGE, BZ = -35.0, 118.0, 10.0  # where cad/bench.py puts the board
mesh = json.load(open(f"{src}/cad/mesh.json"))
leads = {k[-1]: np.array(v["p"]) for k, v in mesh.pop("leads").items()}
parts = [{"name": n.lower().replace(" ", "_"), "p": m["v"], "t": m["f"]} for n, m in mesh.items()]

def frame(p):
    """Two unit vectors across a polyline, turned as little as possible from point to point."""
    d = np.gradient(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    u = np.cross(d[0], [0.3, 0.2, 1]); us = []
    for t in d:
        u = u - t * (u @ t); u /= np.linalg.norm(u); us.append(u)
    us = np.array(us)
    return us, np.cross(d, us)

for sign, p in leads.items():
    u, v = frame(p); n = 12; a = np.arange(n) * 2 * np.pi / n
    ring = (p[:, None] + 1.3 * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * v[:, None])).reshape(-1, 3)
    t = [x for i in range(len(p) - 1) for j in range(n) for k in [(j + 1) % n] for x in (i*n+j, i*n+k, i*n+n+k, i*n+j, i*n+n+k, i*n+n+j)]
    parts.append({"name": "lead_plus" if sign == "+" else "lead_minus", "p": ring.round(3).reshape(-1).tolist(), "t": t})

# The board, from KiCad's glTF: metres with y up, to bench millimetres with z up
glb = tempfile.mktemp(".glb")
subprocess.run(["kicad-cli", "pcb", "export", "glb", "--subst-models", "--user-origin", "0x0mm", "-f", "-o", glb, f"{src}/hardware/quadrant.kicad_pcb"], check=True, stdout=subprocess.DEVNULL)
d = open(glb, "rb").read(); os.remove(glb)
n = struct.unpack("<I", d[12:16])[0]; G = json.loads(d[20:20 + n]); B = d[28 + n:]
def accessor(i):
    a = G["accessors"][i]; b = G["bufferViews"][a["bufferView"]]; k = {"SCALAR": 1, "VEC3": 3}[a["type"]]
    return np.frombuffer(B, {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]], a["count"] * k, b.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)
def turn(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
P, T, count = [], [], 0
def walk(i, M):
    global count
    node = G["nodes"][i]; L = np.eye(4)
    if "matrix" in node: L = np.array(node["matrix"]).reshape(4, 4).T
    else: L[:3, :3] = turn(node.get("rotation", (0, 0, 0, 1))) @ np.diag(node.get("scale", (1, 1, 1))); L[:3, 3] = node.get("translation", (0, 0, 0))
    M = M @ L
    for q in G["meshes"][node["mesh"]]["primitives"] if "mesh" in node else []:
        p = accessor(q["attributes"]["POSITION"]) @ M[:3, :3].T + M[:3, 3]
        P.append(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1) * 1000 + (BX, EDGE, BZ)); T.append(accessor(q["indices"]).reshape(-1).astype(int) + count); count += len(p)
    for k in node.get("children", []): walk(k, M)
for i in G["scenes"][G.get("scene", 0)]["nodes"]: walk(i, np.eye(4))
P = np.vstack(P); assert abs(P[:, 1].max() - EDGE) < .3
parts.append({"name": "board", "p": P.round(3).reshape(-1).tolist(), "t": np.concatenate(T).tolist()})

# Outlines of the copper on the top face, one shape per net. pcbnew comes with KiCad, for the system Python.
code = '''
import json, sys, pcbnew
b = pcbnew.LoadBoard(sys.argv[1]); F = pcbnew.F_Cu; nets = {}; out = []
def add(item): item.TransformShapeToPolygon(nets.setdefault(item.GetNetname(), pcbnew.SHAPE_POLY_SET()), F, 0, 20000, pcbnew.ERROR_INSIDE)
for t in b.GetTracks():
    if t.Type() != pcbnew.PCB_VIA_T and t.GetLayer() == F: add(t)
for f in b.GetFootprints():
    for q in f.Pads():
        if q.IsOnLayer(F): add(q)
for z in b.Zones():
    if z.IsOnLayer(F): nets.setdefault(z.GetNetname(), pcbnew.SHAPE_POLY_SET()).Append(z.GetFilledPolysList(F))
for s in nets.values():
    s.Simplify()
    for i in range(s.OutlineCount()):
        for c in [s.Outline(i)] + [s.Hole(i, h) for h in range(s.HoleCount(i))]:
            out.append([[pcbnew.ToMM(c.CPoint(k).x), pcbnew.ToMM(c.CPoint(k).y)] for k in range(c.PointCount())])
print("COPPER" + json.dumps(out))
'''
run = subprocess.run(["/usr/bin/python3", "-c", code, f"{src}/hardware/quadrant.kicad_pcb"], check=True, capture_output=True, text=True).stdout
p, sharp = [], []
for ring in json.loads(run.split("COPPER")[1]):
    n = len(p) // 3
    for x, y in ring: p += [round(BX + x, 3), round(EDGE - y, 3), BZ + 1.7]
    for k in range(len(ring)): sharp += [n + k, n + (k + 1) % len(ring)]
parts.append({"name": "copper", "p": p, "t": [], "sharp": sharp})

# One loop, good for driving and braking: bus capacitors, Q1, motor, shunt, Q4, back to the capacitors.
# The value is the average voltage there over the bus voltage, with the bridge at half output.
at = lambda x, y, z=2.2: [BX + x, EDGE - y, BZ + 1.6 + z]
seg = [([at(22, 28), at(38, 15), at(45, 10), at(52.5, 5)], 1, 1), ([at(52.5, 5), at(55, 5)], 1, .75), ([at(55, 5), at(59, 12), at(59, 30), at(100, 30), at(116, 30, 6)], .75, .75),
       (leads["+"], .75, .75), (leads["-"][::-1], .25, .25), ([at(116, 25, 6), at(115, 18), at(115, 12), at(112, 5), at(103.5, 5)], .25, .25), ([at(103.5, 5), at(106, 5)], .25, 0), ([at(106, 5), at(106, 37), at(38, 37), at(29.5, 28)], 0, 0)]
# The supply gives half the motor current at half output, so it gets half the strands.
feed = [([at(8, 24, 6), at(11, 19), at(13, 16), at(13, 8), at(13, 5)], 1, 1), ([at(15, 5), at(18, 9), at(22, 20), at(22, 28)], 1, 1)]
lines = []
for k, n, path in [(k, 9, seg) for k in range(9)] + [(k, 5, feed) for k in range(5)]:
    a = 2 * np.pi * k / n
    line = []
    for p, v0, v1 in path:
        p = np.array(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; m = max(3, int(s[-1] / 3)); q = np.linspace(0, s[-1], m)
        c = np.stack([np.interp(q, s, p[:, i]) for i in range(3)], 1); u, v = frame(c); c = c + 1.9 * (np.cos(a) * u + np.sin(a) * v)
        line += [[*x.round(2).tolist(), round(float(w), 3)] for x, w in zip(c, np.linspace(v0, v1, m))]
    lines.append(line)
json.dump({"parts": parts, "lines": lines}, open(out, "w"))
print(len(parts), "parts", len(sharp) // 2, "copper edges", sum(len(q["t"]) // 3 for q in parts), "triangles", len(lines), "lines of", len(lines[0]), "points")
