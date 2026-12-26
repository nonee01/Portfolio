"""Writes the spherical pendulum of the Pendule simple application as JSON, in millimetres, for pack-models.mjs.
Usage, with the Python of that project: python scripts/export-pendulum.py <out.json> <equation.svg>"""
import json
import sys

import matplotlib
import numpy as np
from matplotlib import mathtext
from pendule_simple import espace as e3
from pendule_simple.scenes import Espace, bati_tripode

matplotlib.rcParams["mathtext.fontset"] = "cm"
R = Espace.RAYON_MASSE


def part(name, mesh, field):
    p = mesh.sommets * 1000
    t = [i for f, n in zip(mesh.faces, mesh.tailles) for k in range(1, n - 1) for i in (int(f[0]), int(f[k]), int(f[k + 1]))]
    return {"name": name, "p": p.round(4).ravel().tolist(), "t": t, "value": field(mesh.sommets).round(4).tolist() if field else None}


mass = e3.assembler((e3.sphere(R, 40, 24), None, (0, 0, -1.0)))
parts = [
    part("tripod", bati_tripode(Espace.SOL), None),
    # The speed along the rod is v r / L, so the colour only needs r / L.
    part("rod", e3.tube(0.011, -0.02, -(1.0 - 0.9 * R), 16, 24), lambda p: np.linalg.norm(p, axis=1)),
    part("mass", mass, lambda p: np.ones(len(p))),
]
with open(sys.argv[1], "w") as f:
    json.dump(parts, f)
mathtext.math_to_image(Espace.formule, sys.argv[2], dpi=72, format="svg")
